-- 589 · A family asks to withdraw; part refunds; a credit note for every taxable refund; the receipt's versions
-- (Board Ready Stage 5 Part 4 Session 4B, Session 1, 2026-12-02).
--
-- Plan of record: docs/projects/active/BOARD_READY_PLAN.md Stage 5, "Part 4 Session 4B RULED 2026-12-02" (rulings 3, 4, 5, 7, 8)
-- and Part 4 Session 1 ruling 6. Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md Session 1.
-- Reviews: docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md (MUST 3, 4, 5, 6, 7; SHOULD 10) and
-- docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md (S2, S4).
--
--   1. club_event_withdraw_requests (NEW): the family's request, counts only (2 adults, 1 child) on the payment record's side; the
--      first names it ticked live on the sign-up (club_event_signup_people.withdraw_request_id) and ride its clean-up clock. One
--      open request per sign-up. kind 'moved' is Session 2's (after the club moves the event: no Say no, the fee share fixed).
--   2. club_event_refunds: reason 'withdraw' (a part refund, never whole); every refund stores its ticket and fee parts and their
--      tax ONCE, when it opens (/accounting MUST 3) — the books, the credit note, the window and the email print the same figures.
--      Prior refunds of EVERY reason count (584 counted only 'stripe_dashboard'): no money goes back twice (ruling 7, MUST 5).
--   3. A credit note for every refund that settles on a Taxable sign-up — part, fee-only and $0.00-tax included (MUST 4); 584 wrote
--      one only for a whole refund. Never altered; a cancelled one keeps its number (MUST 7, unchanged).
--   4. club_event_receipts (NEW): version 2 and later of "Receipt for event tickets", each stored whole when money goes back (or a
--      refund comes back) and never edited (ruling 4, SHOULD 4). Version 1 is the frozen payment record itself.
--   5. Refund and take off the list with nothing left to refund (all of it already refunded in Stripe) takes the family off with no
--      money moving; a cancel does the same for such a sign-up. Mark refunded is refused only while Stripe has a refund UNDER WAY.
--      A refund in the club's Stripe dashboard is refused while a withdrawal of the same payment is still going back.
--   6. A request naming everyone still on the sign-up goes through Refund and take off the list (ruling 8: the fee back in full,
--      no tick; names kept under Refunded, mig 586). A cancel or a take-off closes an open request.
--
-- club_event_refund_ends_signup and club_event_signup_end (mig 586) are NOT re-created: a withdrawal never ends a sign-up, and the
-- whole request uses the take-off path as 586 left it.
--
-- Re-created from mig 584 (changes marked ▶ 589): club_event_refund_lines, _done, _undone, _open, _take_off, _answer, _marked,
-- club_event_paid_cancel, club_event_refund_from_stripe, club_event_payment_undo.
--
-- Errors: ES046 the request is refused (not paid, clearing, taken back, cancelled, a person not on it or already said no to),
-- ES047 a request is already open, ES048 the request was already answered, ES049 a refund is still on its way on this sign-up,
-- ES050 a yes for part of a sign-up whose payment was taken back (or that is off the list) since the family asked: nothing to refund.

begin;

-- ─── 1 · The request ─────────────────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_event_withdraw_requests (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  payment_id       uuid not null references public.club_event_payments(id) on delete cascade,
  -- the clean-up deletes the sign-up; the request stays with the payment record, counts only
  signup_id        uuid references public.club_event_signups(id) on delete set null,
  kind             text not null default 'ordinary' check (kind in ('ordinary', 'moved')),
  state            text not null default 'open' check (state in ('open', 'approved', 'declined', 'closed')),
  everyone         boolean not null,
  adult_count      integer not null check (adult_count >= 0),
  child_count      integer not null check (child_count >= 0),
  fee_ticked       boolean,
  refund_id        uuid references public.club_event_refunds(id) on delete set null,
  asked_at         timestamptz not null default now(),
  answered_at      timestamptz,
  answered_by      uuid references auth.users(id) on delete set null,
  answered_by_name text check (answered_by_name is null or char_length(btrim(answered_by_name)) between 1 and 120),
  closed_by        text check (closed_by is null or closed_by in ('cancel', 'take_off')),
  created_at       timestamptz not null default now(),
  constraint club_event_withdraw_requests_shape check (
    adult_count + child_count >= 1
    and (state = 'open') = (answered_at is null)
    and (state not in ('approved', 'declined') or answered_by_name is not null)
    and (state = 'closed') = (closed_by is not null)
    and (fee_ticked is null or state = 'approved'))
);
create unique index if not exists club_event_withdraw_requests_open_uniq on public.club_event_withdraw_requests (payment_id) where state = 'open';
create index if not exists club_event_withdraw_requests_org_idx on public.club_event_withdraw_requests (org_id, state);
create index if not exists club_event_withdraw_requests_signup_idx on public.club_event_withdraw_requests (signup_id);
create index if not exists club_event_withdraw_requests_refund_idx on public.club_event_withdraw_requests (refund_id);
alter table public.club_event_withdraw_requests enable row level security;
revoke all on public.club_event_withdraw_requests from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_withdraw_requests — read-only to the server; every write is a club_event_withdraw_* function (mig 589)
grant select on public.club_event_withdraw_requests to service_role;
comment on table public.club_event_withdraw_requests is
  'A family''s request to withdraw people from a PAID club event sign-up (Board Ready Stage 5 Part 4 Session 4B, mig 589; Part 4 ruling 6, 4B rulings 3 and 8): no box to write in. Counts only (adult_count, child_count); the first names it ticked live on the sign-up (club_event_signup_people.withdraw_request_id) and go with it at the clean-up. state: open (one per payment) → approved (the club refunded the ticked people''s tickets, plus the fee share when fee_ticked; refund_id is that refund, null when nothing was left to refund) · declined (Say no: the door stays closed for the people it named) · closed (a cancel or a take-off refunded everything first; closed_by). everyone: it named everyone still on the sign-up, so a yes is Refund and take off the list (ruling 8: the fee back in full, no tick). kind moved (Session 2): asked after the club moved the event; no Say no, the fee share fixed. Kept with the payment record for as long as the organization exists.';
comment on column public.club_event_withdraw_requests.answered_by_name is 'Who answered, the name as written then (no free text from the club).';

alter table public.club_event_signup_people add column if not exists withdraw_request_id uuid references public.club_event_withdraw_requests(id) on delete set null;
alter table public.club_event_signup_people add column if not exists withdrawn_at timestamptz;
alter table public.club_event_signup_people drop constraint if exists club_event_signup_people_withdrawn;
alter table public.club_event_signup_people add constraint club_event_signup_people_withdrawn
  check ((withdrawn_at is null or (not coming and withdraw_request_id is not null)));
create index if not exists club_event_signup_people_withdraw_idx on public.club_event_signup_people (withdraw_request_id) where withdraw_request_id is not null;
comment on column public.club_event_signup_people.withdraw_request_id is
  'The last withdraw request that named this person (mig 589). Open: asked. Declined: the family can''t ask again for this person (the club said no; Session 2 reopens it after a move). Approved: withdrawn_at is set.';
comment on column public.club_event_signup_people.withdrawn_at is
  'When the club''s yes to a withdraw request took this person off a paid sign-up (mig 589): coming is false, their answers were deleted at once (/legal 4B S4); the name rides the sign-up''s clean-up clock.';

-- ─── 2 · The refund's parts, stored once ───────────────────────────────────────────────────────────────────────────

alter table public.club_event_refunds add column if not exists tickets_cents integer not null default 0 check (tickets_cents >= 0);
alter table public.club_event_refunds add column if not exists tickets_tax_cents integer not null default 0 check (tickets_tax_cents >= 0);
alter table public.club_event_refunds add column if not exists fee_tax_cents integer not null default 0 check (fee_tax_cents >= 0);
comment on column public.club_event_refunds.tickets_cents is
  'The tickets part of this refund (mig 589), with fee_back_cents the processing-fee part: amount_cents = tickets_cents + fee_back_cents (the club''s refunds). Stored when the refund opens, with tickets_tax_cents and fee_tax_cents worked ONCE on the running total of every earlier refund of the record, the last share taking the cents (/accounting 4B MUST 3); the books, the credit note and every window and email print these.';
comment on column public.club_event_refunds.fee_back_cents is
  'The processing-fee part of this refund (since mig 589 stored when it opens; before, when it settled). 0 when the club pays the fee or the payment was made to the club.';
comment on column public.club_event_refunds.tax_back_cents is 'tickets_tax_cents + fee_tax_cents (mig 589: stored when it opens).';

alter table public.club_event_refunds drop constraint if exists club_event_refunds_reason_check;
alter table public.club_event_refunds add constraint club_event_refunds_reason_check
  check (reason in ('late_payment', 'cancel', 'take_off', 'stripe_dashboard', 'withdraw'));

-- What every non-void club refund before this one of the record took: tickets, their tax, fee, its tax.
create or replace function public.club_event_refund_prior(p_m public.club_event_payments, p_not uuid, p_before timestamptz default null)
returns table(tickets int, tickets_tax int, fee int, fee_tax int, amount int)
language sql stable set search_path = public, pg_temp as $$
  select coalesce(sum(r.tickets_cents), 0)::int, coalesce(sum(r.tickets_tax_cents), 0)::int,
         coalesce(sum(r.fee_back_cents), 0)::int, coalesce(sum(r.fee_tax_cents), 0)::int, coalesce(sum(r.amount_cents), 0)::int
    from club_event_refunds r
   where r.payment_id = p_m.id and r.reason <> 'late_payment' and r.status not in ('void', 'failed')
     and r.id is distinct from p_not and (p_before is null or r.created_at < p_before)
$$;
revoke all on function public.club_event_refund_prior(public.club_event_payments, uuid, timestamptz) from public, anon, authenticated;

-- The tax inside a tickets part and a fee part, worked on the running total (/accounting 4B MUST 3): the tax at the new running total
-- less what earlier refunds already took, the part that reaches the whole taking exactly what is left.
create or replace function public.club_event_refund_split(p_m public.club_event_payments, p_tickets int, p_fee int, p_not uuid,
  p_before timestamptz default null)
returns table(tickets_tax int, fee_tax int)
language plpgsql stable set search_path = public, pg_temp as $$
declare v_p record; v_fee int := case when p_m.fee_payer = 'family' then p_m.fee_cents else 0 end;
  v_fee_tax int := case when p_m.fee_payer = 'family' then p_m.fee_tax_cents else 0 end;
begin
  select * into v_p from club_event_refund_prior(p_m, p_not, p_before);
  tickets_tax := case when p_tickets <= 0 then 0 else least(p_tickets, greatest(0,
    (case when v_p.tickets + p_tickets >= p_m.total_cents then p_m.tax_cents
          when p_m.total_cents > 0 then round((v_p.tickets + p_tickets)::numeric * p_m.tax_cents / p_m.total_cents)::int else 0 end)
    - v_p.tickets_tax)) end;
  fee_tax := case when p_fee <= 0 then 0 else least(p_fee, greatest(0,
    (case when v_p.fee + p_fee >= v_fee then v_fee_tax
          when v_fee > 0 then round((v_p.fee + p_fee)::numeric * v_fee_tax / v_fee)::int else 0 end)
    - v_p.fee_tax)) end;
  return next;
end $$;
revoke all on function public.club_event_refund_split(public.club_event_payments, int, int, uuid, timestamptz) from public, anon, authenticated;

-- The rows 584 wrote get their parts the way 584 booked them (tickets first on what earlier refunds left), in the order they opened.
do $backfill$
declare v_r record; v_m public.club_event_payments%rowtype; v_p record; v_t int; v_f int; v_s record;
begin
  for v_r in select * from club_event_refunds where reason <> 'late_payment' order by created_at, id loop
    select * into v_m from club_event_payments where id = v_r.payment_id;
    select * into v_p from club_event_refund_prior(v_m, v_r.id, v_r.created_at);
    v_t := least(v_r.amount_cents, greatest(v_m.total_cents - v_p.tickets, 0));
    v_f := v_r.amount_cents - v_t;
    select * into v_s from club_event_refund_split(v_m, v_t, v_f, v_r.id, v_r.created_at);
    update club_event_refunds set tickets_cents = v_t, fee_back_cents = v_f, tickets_tax_cents = v_s.tickets_tax,
           fee_tax_cents = v_s.fee_tax, tax_back_cents = v_s.tickets_tax + v_s.fee_tax
     where id = v_r.id;
  end loop;
end $backfill$;

alter table public.club_event_refunds drop constraint if exists club_event_refunds_shape;
alter table public.club_event_refunds add constraint club_event_refunds_shape check (
  (reason not in ('late_payment', 'stripe_dashboard') or online_payment_id is not null)
  and ((rail is null) = (online_payment_id is null) or reason = 'late_payment')
  and (reason = 'late_payment' or (fee_returned_cents is null and stripe_fee_refund_id is null and fee_return_error is null))
  and (reason in ('stripe_dashboard', 'withdraw') or whole)                                          -- ▶ 589
  and (reason <> 'withdraw' or not whole)                                                            -- ▶ 589
  and (reason = 'late_payment' or (amount_cents = tickets_cents + fee_back_cents
                                   and tax_back_cents = tickets_tax_cents + fee_tax_cents))          -- ▶ 589
  and (status <> 'by_hand' or by_hand_at is not null)
  and (status <> 'void' or voided_at is not null)
  and ((by_hand_method is null) = (marked_at is null))
  and (marked_at is null or marked_by_name is not null)
  and (status <> 'waiting' or (reason = 'cancel' and rail = 'bank_debit')));
-- One withdrawal still going back per record (the answer window says "A refund is already on its way for this sign-up").
create unique index if not exists club_event_refunds_withdraw_uniq on public.club_event_refunds (payment_id)
  where reason = 'withdraw' and status in ('pending', 'by_hand');
comment on table public.club_event_refunds is
  'A refund of a club event payment. late_payment (mig 581): FieldLogicHQ''s own, of a payment that arrived after its spots were gone (our fee returned, ruling 13; no credit note). cancel / take_off (mig 584, Session 4A): the club''s, of everything left — card and bank back the way they came (pending → succeeded, or failed → by_hand), a recorded payment on Refund by hand from the start, a bank debit still clearing at a cancel waiting until it clears; our fee and Stripe''s are never returned. withdraw (mig 589, Session 4B): the club''s yes to a family''s request for some of its people (their ticket prices, plus their price-weighted share of the family''s processing fee when ticked); never whole. stripe_dashboard: a refund the club made in its own Stripe account, booked (whole: the sign-up ends; part: nobody comes off). Each stores its ticket and fee parts and their tax when it opens (mig 589). Every succeeded refund of a taxable sign-up has its credit note (club_event_credit_notes). Who started it and who marked it refunded are kept; no free text.';

-- ─── 3 · The receipt's versions ────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_event_receipts (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  payment_id  uuid not null references public.club_event_payments(id) on delete cascade,
  version     integer not null check (version >= 2),
  issued_on   date not null,
  refund_id   uuid references public.club_event_refunds(id) on delete set null,
  total_cents integer not null check (total_cents >= 0),
  body        jsonb not null check (jsonb_typeof(body) = 'object'),
  created_at  timestamptz not null default now(),
  unique (payment_id, version)
);
create index if not exists club_event_receipts_org_idx on public.club_event_receipts (org_id, issued_on);
create index if not exists club_event_receipts_refund_idx on public.club_event_receipts (refund_id);
alter table public.club_event_receipts enable row level security;
revoke all on public.club_event_receipts from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_receipts — read-only to the server; every version is written by club_event_receipt_reissue (mig 589)
grant select on public.club_event_receipts to service_role;
comment on table public.club_event_receipts is
  '"Receipt for event tickets", version 2 and later (Board Ready Stage 5 Part 4 Session 4B, mig 589; 4B ruling 4; /accounting 4B MUST 1, 7, SHOULD 4). Version 1 is the frozen payment record (club_event_payments) as it was paid. A new version is written whole when money goes back (a refund settles) or comes back (a refund that failed after it was made) — never edited. body: the figures that version prints (counts by kind and their prices, the fee and tax still standing, the dated rows for refunds that took nobody off, the refunds in the Paid line, the live credit notes) — counts only, never an attendee''s name. refund_id: the refund that caused it. Kept with the payment record for as long as the organization exists.';

-- What a receipt version prints, from the record and (p_refunds) every refund that settled.
create or replace function public.club_event_receipt_body(p_m public.club_event_payments, p_refunds boolean)
returns jsonb language plpgsql stable set search_path = public, pg_temp as $$
declare v_fee int := case when p_m.fee_payer = 'family' then p_m.fee_cents else 0 end;
  v_fee_tax int := case when p_m.fee_payer = 'family' then p_m.fee_tax_cents else 0 end;
  v_charge int; v_adults int := p_m.adult_count; v_children int := p_m.child_count;
  v_off_fee int := 0; v_tt int := 0; v_ft int := 0; v_back int := 0; v_whole boolean := false;
  v_refunds jsonb := '[]'::jsonb; v_rows jsonb := '[]'::jsonb; v_notes jsonb := '[]'::jsonb; v_r record; v_q record;
begin
  v_charge := p_m.total_cents + case when p_m.rail is not null and p_m.received_again_at is null then v_fee else 0 end;
  if p_m.rail is null or p_m.received_again_at is not null then v_fee := 0; v_fee_tax := 0; end if;
  if p_refunds then
    for v_r in select r.*, n.seq as note_seq from club_event_refunds r
                 left join club_event_credit_notes n on n.refund_id = r.id and n.cancelled_at is null
                where r.payment_id = p_m.id and r.reason <> 'late_payment' and r.status = 'succeeded'
                order by r.succeeded_at, r.created_at, r.id loop
      v_back := v_back + v_r.amount_cents; v_tt := v_tt + v_r.tickets_tax_cents; v_ft := v_ft + v_r.fee_tax_cents;
      v_refunds := v_refunds || jsonb_build_array(jsonb_build_object('on', v_r.refunded_on, 'amountCents', v_r.amount_cents));
      if v_r.reason = 'stripe_dashboard' and not v_r.whole then
        -- a refund that took nobody off: its own dated row (/accounting 4B MUST 1)
        v_rows := v_rows || jsonb_build_array(jsonb_build_object('on', v_r.refunded_on, 'amountCents', v_r.amount_cents,
          'taxCents', v_r.tax_back_cents, 'noteSeq', v_r.note_seq));
      else
        v_off_fee := v_off_fee + v_r.fee_back_cents;
        if v_r.reason <> 'withdraw' then v_whole := true; end if;
      end if;
    end loop;
    for v_q in select q.adult_count, q.child_count from club_event_withdraw_requests q
                left join club_event_refunds r on r.id = q.refund_id
                where q.payment_id = p_m.id and q.state = 'approved' and not q.everyone
                  and (q.refund_id is null or r.status = 'succeeded') loop
      v_adults := v_adults - v_q.adult_count; v_children := v_children - v_q.child_count;
    end loop;
    if v_whole then v_adults := 0; v_children := 0; end if;
    select coalesce(jsonb_agg(n.id order by n.seq), '[]'::jsonb) into v_notes
      from club_event_credit_notes n where n.payment_id = p_m.id and n.cancelled_at is null;
  end if;
  return jsonb_build_object(
    'adults', greatest(v_adults, 0), 'children', greatest(v_children, 0), 'priceKind', p_m.price_kind,
    'adultCents', p_m.adult_cents, 'childCents', p_m.child_cents,
    'feeCents', greatest(v_fee - v_off_fee, 0), 'feeTaxCents', greatest(v_fee_tax - v_ft, 0),
    'ticketsTaxCents', greatest(p_m.tax_cents - v_tt, 0), 'chargeCents', v_charge, 'totalCents', greatest(v_charge - v_back, 0),
    'refunds', v_refunds, 'rows', v_rows, 'notes', v_notes);
end $$;
revoke all on function public.club_event_receipt_body(public.club_event_payments, boolean) from public, anon, authenticated;

-- A new version of the receipt, written whole (never an edit). Only a record that was paid has a receipt.
create or replace function public.club_event_receipt_reissue(p_payment uuid, p_refund uuid)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype; v_v int; v_body jsonb; v_id uuid;
begin
  select * into v_m from club_event_payments where id = p_payment;
  if not found or v_m.paid_on is null then return null; end if;
  select coalesce(max(r.version), 1) + 1 into v_v from club_event_receipts r where r.payment_id = p_payment;
  v_body := club_event_receipt_body(v_m, true);
  insert into club_event_receipts(org_id, payment_id, version, issued_on, refund_id, total_cents, body)
  values (v_m.org_id, v_m.id, v_v, (now() at time zone 'America/Toronto')::date, p_refund, (v_body->>'totalCents')::int, v_body)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.club_event_receipt_reissue(uuid, uuid) from public, anon, authenticated;

-- ─── 4 · The books, the credit note and the receipt, from the stored parts (▶ 589 on mig 584's) ─────────────────────

create or replace function public.club_event_refund_lines(
  p_m public.club_event_payments, p_r public.club_event_refunds, p_day date, p_method text, p_note text
) returns table(tickets_entry uuid, fee_entry uuid, tax_entry uuid, cost_entry uuid, fee_back integer, tax_back integer)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ledger uuid := club_general_ledger(p_m.org_id); v_cat uuid; v_item uuid; v_line text := club_event_line_name(p_m);
  v_day date := club_sponsor_book_day(p_m.org_id, p_day);
  v_t_gross int; v_t_tax int; v_f_gross int; v_f_tax int; v_fee_income boolean; v_tax_line int;
begin
  -- ▶ 589: the parts and their tax were worked once when the refund opened (/accounting 4B MUST 3); never recomputed here.
  v_t_gross := p_r.tickets_cents; v_t_tax := p_r.tickets_tax_cents;
  v_f_gross := p_r.fee_back_cents; v_f_tax := p_r.fee_tax_cents;
  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_m.org_id) w;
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

create or replace function public.club_event_refund_done(p_refund uuid, p_day date, p_method text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_l record;
  v_seq int; v_number text; v_note uuid; v_today date := (now() at time zone 'America/Toronto')::date;
  v_charge int; v_before int;
begin
  select * into v_r from club_event_refunds where id = p_refund;
  select * into v_m from club_event_payments where id = v_r.payment_id;
  v_charge := v_m.total_cents + case when v_m.fee_payer = 'family' and v_m.rail is not null and v_m.received_again_at is null then v_m.fee_cents else 0 end;
  -- ▶ 589: every refund of a Taxable sign-up gets its note — part, fee-only and $0.00-tax included (/accounting 4B MUST 4).
  if v_m.tax_class = 'taxable' then
    select coalesce(max(n.seq), 0) + 1 into v_seq from club_event_credit_notes n where n.payment_id = v_m.id;
    v_number := v_m.ref || '-C' || v_seq;
  end if;
  select * into v_l from club_event_refund_lines(v_m, v_r, p_day, p_method,
    case when v_number is not null then 'credit note ' || v_number end);
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = club_sponsor_book_day(v_m.org_id, p_day),
         tickets_entry_id = v_l.tickets_entry, fee_entry_id = v_l.fee_entry, tax_entry_id = v_l.tax_entry,
         cost_entry_id = coalesce(v_l.cost_entry, cost_entry_id), failure_reason = null
   where id = v_r.id;
  select coalesce(sum(r.amount_cents), 0) into v_before from club_event_refunds r
   where r.payment_id = v_m.id and r.status = 'succeeded' and r.reason <> 'late_payment' and r.id <> v_r.id;
  if v_number is not null then
    insert into club_event_credit_notes(org_id, payment_id, refund_id, seq, number, issued_on, seller_name, tax_number, payer_name,
      ref, event_name, event_starts_on, paid_on, amount_cents, tax_cents, fee_cents, fee_tax_cents, tax_name, tax_rate_bp, stands_paid_cents)
    values (v_m.org_id, v_m.id, v_r.id, v_seq, v_number, v_today, v_m.seller_name, v_m.tax_number, v_m.contact_name,
      v_m.ref, v_m.event_name, v_m.event_starts_on, v_m.paid_on, v_r.amount_cents, v_r.tax_back_cents, v_r.fee_back_cents,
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

create or replace function public.club_event_refund_undone(p_refund uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_e record;
  v_today date := (now() at time zone 'America/Toronto')::date; v_closed date; v_left int;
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
    -- ▶ 589: another refund of it may still stand
    select count(*)::int into v_left from club_event_refunds r
     where r.payment_id = v_m.id and r.status = 'succeeded' and r.reason <> 'late_payment' and r.id <> v_r.id;
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = case when v_left > 0 then 'partly_refunded' else 'paid' end, updated_at = now()
     where id = v_r.online_payment_id and status in ('refunded', 'partly_refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
  end if;
  -- ▶ 589: the receipt is reissued with the figures restored (the cancelled note is no longer printed). The caller moves the row
  -- off succeeded first or right after; the body counts only succeeded refunds, so it is written once the row has left it.
end $$;
revoke all on function public.club_event_refund_undone(uuid) from public, anon, authenticated;

-- ─── 5 · Opening a club refund, from its parts ─────────────────────────────────────────────────────────────────────

-- What is left of the record to refund, by part: tickets and the family's processing fee (online only) less every refund before.
create or replace function public.club_event_refund_left(p_m public.club_event_payments)
returns table(tickets int, fee int)
language plpgsql stable set search_path = public, pg_temp as $$
declare v_p record; v_online boolean := p_m.rail is not null and p_m.received_again_at is null;
begin
  select * into v_p from club_event_refund_prior(p_m, null);
  tickets := greatest(p_m.total_cents - v_p.tickets, 0);
  fee := case when v_online and p_m.fee_payer = 'family' then greatest(p_m.fee_cents - v_p.fee, 0) else 0 end;
  return next;
end $$;
revoke all on function public.club_event_refund_left(public.club_event_payments) from public, anon, authenticated;

-- A refund of p_tickets + p_fee cents, its tax worked once now. The record is locked by the caller.
create or replace function public.club_event_refund_open_parts(
  p_m public.club_event_payments, p_reason text, p_tickets int, p_fee int, p_actor uuid, p_actor_name text
) returns public.club_event_refunds language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_online boolean; v_status text; v_why text; v_s record;
  v_today date := (now() at time zone 'America/Toronto')::date;
begin
  if p_tickets + p_fee <= 0 then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  v_online := p_m.rail is not null and p_m.received_again_at is null;
  if p_m.state = 'clearing' then v_status := 'waiting';
  elsif not v_online then v_status := 'by_hand';
  elsif p_m.rail = 'bank_debit' and p_m.paid_on < v_today - 180 then v_status := 'by_hand'; v_why := 'too_old';
  else v_status := 'pending'; end if;
  select * into v_s from club_event_refund_split(p_m, p_tickets, p_fee, null);
  insert into club_event_refunds(org_id, payment_id, online_payment_id, reason, rail, amount_cents, status, livemode,
    started_by, started_by_name, by_hand_at, failure_reason, whole,
    tickets_cents, fee_back_cents, tickets_tax_cents, fee_tax_cents, tax_back_cents)
  values (p_m.org_id, p_m.id, case when v_online then p_m.online_payment_id end, p_reason, case when v_online then p_m.rail end,
    p_tickets + p_fee,
    v_status, coalesce((select o.livemode from online_payments o where o.id = p_m.online_payment_id), false),
    p_actor, left(btrim(p_actor_name), 120), case when v_status = 'by_hand' then now() end, v_why, p_reason <> 'withdraw',
    p_tickets, p_fee, v_s.tickets_tax, v_s.fee_tax, v_s.tickets_tax + v_s.fee_tax)
  returning * into v_r;
  return v_r;
end $$;
revoke all on function public.club_event_refund_open_parts(public.club_event_payments, text, int, int, uuid, text) from public, anon, authenticated;

-- Everything left (rulings 9, 4A-5): the cancel's and the take-off's. ▶ 589: every earlier refund counts, not only Stripe's.
create or replace function public.club_event_refund_open(
  p_m public.club_event_payments, p_reason text, p_actor uuid, p_actor_name text
) returns public.club_event_refunds language plpgsql security definer set search_path = public, pg_temp as $$
declare v_left record;
begin
  select * into v_left from club_event_refund_left(p_m);
  return club_event_refund_open_parts(p_m, p_reason, v_left.tickets, v_left.fee, p_actor, p_actor_name);
end $$;
revoke all on function public.club_event_refund_open(public.club_event_payments, text, uuid, text) from public, anon, authenticated;

-- A take-off (or a cancel) of a paid sign-up whose money all went back already: the names stay, the answers go (as mig 586's
-- take-off), no money moves (/accounting 4B MUST 5: "a take-off with no money moving exists").
create or replace function public.club_event_signup_off_refunded(p_signup uuid, p_state text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_s public.club_event_signups%rowtype;
begin
  select * into v_s from club_event_signups where id = p_signup;
  if not found then return; end if;
  if v_s.submission_id is not null then delete from club_form_submissions where id = v_s.submission_id; end if;
  update club_event_signups set state = p_state, submission_id = null, ended_at = coalesce(ended_at, now()), updated_at = now()
   where id = p_signup;
end $$;
revoke all on function public.club_event_signup_off_refunded(uuid, text) from public, anon, authenticated;

-- ─── 6 · Refund and take off the list (▶ 589 on mig 584's) ──────────────────────────────────────────────────────────
create or replace function public.club_event_refund_take_off(p_org uuid, p_signup uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_left record;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_refund_take_off: who'; end if;
  perform 1 from club_events e where e.id = (select s.event_id from club_event_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_s.state = 'taken_off' then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup for update;
  if not found then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  if v_m.state = 'clearing' then raise exception using errcode = 'ES030', message = 'club_event_paid_signup_stays'; end if;
  select * into v_r from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void';
  if found then
    return jsonb_build_object('refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'already', true);
  end if;
  if not club_event_refundable(v_m) then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  -- ▶ 589: an open request ends here; the take-off refunds everything left.
  update club_event_withdraw_requests set state = 'closed', closed_by = 'take_off', answered_at = now()
   where payment_id = v_m.id and state = 'open';
  select * into v_left from club_event_refund_left(v_m);
  if v_left.tickets + v_left.fee <= 0 then
    -- ▶ 589: all of it already refunded in Stripe: off the list, no money moving (/accounting 4B MUST 5)
    perform club_event_signup_off_refunded(v_s.id, 'taken_off');
    return jsonb_build_object('refundId', null, 'status', 'nothing', 'rail', null, 'already', false);
  end if;
  v_r := club_event_refund_open_parts(v_m, 'take_off', v_left.tickets, v_left.fee, p_actor, p_actor_name);
  if v_r.status = 'by_hand' then perform club_event_refund_ends_signup(v_r); end if;
  return jsonb_build_object('refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'already', false);
end $$;
revoke all on function public.club_event_refund_take_off(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_refund_take_off(uuid, uuid, uuid, text) to service_role;

-- ─── 7 · Stripe's answer (▶ 589 on mig 584's: a withdrawal is answered too; it never ends the sign-up) ─────────────
create or replace function public.club_event_refund_answer(p_refund uuid, p_stripe_refund text, p_status text, p_reason text, p_day date)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_from text; v_note uuid;
  v_undone boolean := false; v_ended boolean := false; v_s public.club_event_signups%rowtype; v_cancelled boolean;
begin
  if p_status not in ('pending', 'succeeded', 'failed') then raise exception 'Unknown refund status'; end if;
  select * into v_r from club_event_refunds where id = p_refund;
  if not found or v_r.reason not in ('cancel', 'take_off', 'stripe_dashboard', 'withdraw') then raise exception 'Not a club refund'; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id;
  if v_m.event_id is not null then
    select e.cancelled_at is not null into v_cancelled from club_events e where e.id = v_m.event_id for update;
  end if;
  if v_m.signup_id is not null then select * into v_s from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id for update;
  if v_r.online_payment_id is not null then perform 1 from online_payments o where o.id = v_r.online_payment_id for update; end if;
  select * into v_r from club_event_refunds where id = p_refund for update;
  v_from := v_r.status;
  if v_r.status in ('void', 'waiting') then return jsonb_build_object('status', v_r.status, 'from', v_from, 'already', true); end if;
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
    if v_r.reason = 'stripe_dashboard' then
      update club_event_refunds set status = 'void', voided_at = now(), failed_at = now(), succeeded_at = null, refunded_on = null,
             tickets_entry_id = null, fee_entry_id = null, tax_entry_id = null, cost_entry_id = null,
             failure_reason = left(coalesce(nullif(btrim(p_reason), ''), 'declined'), 300)
       where id = v_r.id;
      if v_r.whole and v_s.id is not null and v_s.state = 'ended' then
        update club_event_signups set state = 'coming', ended_at = null, updated_at = now() where id = v_s.id;
      end if;
      if v_undone then perform club_event_receipt_reissue(v_m.id, v_r.id); end if;          -- ▶ 589
      return jsonb_build_object('status', 'void', 'from', v_from, 'undone', v_undone, 'already', false);
    end if;
    update club_event_refunds set status = 'by_hand', by_hand_at = now(), failed_at = now(), succeeded_at = null, refunded_on = null,
           tickets_entry_id = null, fee_entry_id = null, tax_entry_id = null, cost_entry_id = null,
           failure_reason = left(coalesce(nullif(btrim(p_reason), ''), 'declined'), 300)
     where id = v_r.id;
    if v_undone then perform club_event_receipt_reissue(v_m.id, v_r.id); end if;            -- ▶ 589
    if v_r.reason = 'take_off' then
      perform club_event_refund_ends_signup(v_r);
    elsif v_r.reason = 'cancel' and v_s.id is not null and v_s.state = 'ended' and coalesce(v_cancelled, false) then
      update club_event_signups set state = 'coming', ended_at = null, updated_at = now() where id = v_s.id;
    end if;
    return jsonb_build_object('status', 'by_hand', 'from', v_from, 'undone', v_undone, 'already', false);
  end if;

  if v_r.status = 'by_hand' then
    if v_r.marked_at is not null then return jsonb_build_object('status', 'succeeded', 'from', v_from, 'already', true, 'twice', true); end if;
    update club_event_refunds set status = 'pending', by_hand_at = null where id = v_r.id;
  end if;
  if v_r.status <> 'succeeded' and v_r.reason <> 'withdraw' then                              -- ▶ 589: a withdrawal took its people off at the yes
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

-- ─── 8 · Mark refunded (▶ 589 on mig 584's: refused only while Stripe has a refund of it UNDER WAY) ─────────────────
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
  -- ▶ 589: an earlier refund that settled is already counted in this row's amount; only one still under way in Stripe, or one
  -- made in Stripe's dashboard after this row opened, refuses (/accounting MUST 4, 4B MUST 5).
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.id <> v_r.id and r.reason <> 'late_payment'
              and (r.status = 'pending' or (r.status = 'succeeded' and r.reason = 'stripe_dashboard' and r.created_at > v_r.created_at))) then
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

-- ─── 9 · Cancel a paid event (▶ 589 on mig 584's: what is left, and an open request closes) ───────────────────────
create or replace function public.club_event_paid_cancel(p_org uuid, p_event uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event public.club_events%rowtype; v_s record; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_out jsonb := '[]'::jsonb; v_kind text; v_left record;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_paid_cancel: who'; end if;
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_gone'; end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES043', message = 'club_event_already_cancelled'; end if;
  for v_s in select s.id, s.state from club_event_signups s where s.event_id = p_event and s.state = 'coming' order by s.created_at, s.id for update loop
    select * into v_m from club_event_payments m where m.signup_id = v_s.id for update;
    if not found then continue; end if;
    v_kind := null; v_r := null;
    -- ▶ 589: a request still open ends with the cancel, whose refund is everything left (build prompt point 6).
    update club_event_withdraw_requests set state = 'closed', closed_by = 'cancel', answered_at = now()
     where payment_id = v_m.id and state = 'open';
    if v_m.state = 'held' and v_m.rail is not null then
      continue;
    elsif v_m.state = 'held' then
      update club_event_payments set state = 'ended', ended_at = now(), ended_by = 'club', updated_at = now() where id = v_m.id;
      update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
      v_kind := 'held';
    elsif v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null then
      update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
      v_kind := 'taken_back';
    elsif v_m.state in ('paid', 'clearing') then
      select * into v_r from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void';
      if not found then
        select * into v_left from club_event_refund_left(v_m);
        if v_left.tickets + v_left.fee <= 0 then
          -- ▶ 589: everything already refunded (in Stripe, or by withdrawals): it ends, no money moving
          perform club_event_signup_off_refunded(v_s.id, 'ended');
          v_kind := 'refunded_before';
          v_r := null;
        else
          v_r := club_event_refund_open(v_m, 'cancel', p_actor, p_actor_name);
        end if;
      end if;
      if v_kind is null then
        v_kind := case v_r.status when 'waiting' then 'clearing' when 'by_hand' then 'by_hand' else 'online' end;
      end if;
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

-- ─── 10 · A refund in the club's own Stripe dashboard (▶ 589 on mig 584's) ───────────────────────────────────────────
-- Every earlier refund counts toward what is left; a withdrawal still going back refuses it (the club would send that money
-- twice); a part refund stores its parts tickets first, and its note follows when it settles (ruling 7).
create or replace function public.club_event_refund_from_stripe(p_online_payment uuid, p_stripe_refund text, p_amount_cents integer, p_status text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_left record; v_rest int; v_t int; v_s record;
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
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.status <> 'void'
              and (r.reason in ('cancel', 'take_off', 'late_payment')
                   or (r.reason = 'withdraw' and r.status in ('pending', 'by_hand')))) then          -- ▶ 589
    return jsonb_build_object('booked', false, 'why', 'already_refunding');
  end if;
  select * into v_left from club_event_refund_left(v_m);                                                -- ▶ 589: every reason
  v_rest := v_left.tickets + v_left.fee;
  if p_amount_cents is null or p_amount_cents <= 0 or p_amount_cents > v_rest then
    return jsonb_build_object('booked', false, 'why', 'more_than_paid');
  end if;
  v_t := least(p_amount_cents, v_left.tickets);                                                         -- tickets first
  select * into v_s from club_event_refund_split(v_m, v_t, p_amount_cents - v_t, null);
  insert into club_event_refunds(org_id, payment_id, online_payment_id, reason, rail, amount_cents, status, livemode, stripe_refund_id, whole,
    tickets_cents, fee_back_cents, tickets_tax_cents, fee_tax_cents, tax_back_cents)
  values (v_m.org_id, v_m.id, v_op.id, 'stripe_dashboard', v_op.rail, p_amount_cents, 'pending', v_op.livemode, p_stripe_refund,
    p_amount_cents = v_rest, v_t, p_amount_cents - v_t, v_s.tickets_tax, v_s.fee_tax, v_s.tickets_tax + v_s.fee_tax)
  returning * into v_r;
  -- a whole refund made in Stripe ends any open request with it
  if v_r.whole then
    update club_event_withdraw_requests set state = 'closed', closed_by = 'take_off', answered_at = now()
     where payment_id = v_m.id and state = 'open';
  end if;
  return jsonb_build_object('refundId', v_r.id, 'whole', v_r.whole, 'known', false);
end $$;
revoke all on function public.club_event_refund_from_stripe(uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.club_event_refund_from_stripe(uuid, text, integer, text) to service_role;

-- ─── 10b · Undo of Mark received (▶ 589 on mig 584's: refused once a withdrawal or a Stripe-dashboard refund has begun) ───────────
-- Mig 578's undo of a mistaken Mark received (as 584 left it; ▶ 589 refuses it once a part of the payment has gone back).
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
  -- ▶ 589 (review 2026-12-02): a withdrawal and a refund made in Stripe's dashboard count too. A recorded payment with a part of it
  -- already refunded (its books lines, its credit note, the receipt's version 2) is never put back to unpaid under them.
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.status <> 'void' and r.reason in ('cancel', 'take_off', 'withdraw', 'stripe_dashboard')) then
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

-- ─── 11 · Ask to withdraw (the family) ─────────────────────────────────────────────────────────────────────────────
-- The family ticks people (or everyone) on Your sign-up, through its link (p_version). Only a PAID sign-up has the door: not a
-- held one (Can't come anymore), not a debit still clearing, not a payment taken back. Until the event starts. One open request.
-- A person the club said no for can't be asked for again (/legal 4B S2; Session 2 reopens it after a move). Returns the request.
create or replace function public.club_event_withdraw_ask(p_org uuid, p_signup uuid, p_version integer, p_people uuid[])
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event public.club_events%rowtype; v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype;
  v_id uuid; v_n int; v_coming int; v_adults int; v_children int; v_kind text := 'ordinary';
begin
  select * into v_event from club_events e
   where e.id = (select s.event_id from club_event_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_s.link_version <> p_version or v_s.state <> 'coming' then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  if now() >= club_event_family_until(v_event) then raise exception using errcode = 'ES004', message = 'club_event_started'; end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup for update;
  if not found or v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
     or v_event.cancelled_at is not null or v_m.total_cents <= 0 then
    raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused';
  end if;
  if exists (select 1 from club_event_withdraw_requests q where q.payment_id = v_m.id and q.state = 'open') then
    raise exception using errcode = 'ES047', message = 'club_event_withdraw_open';
  end if;
  p_people := array(select distinct unnest(p_people));
  select count(*)::int, count(*) filter (where not p.is_child)::int, count(*) filter (where p.is_child)::int into v_n, v_adults, v_children
    from club_event_signup_people p
   where p.signup_id = p_signup and p.coming and p.id = any(p_people)
     and not exists (select 1 from club_event_withdraw_requests q where q.id = p.withdraw_request_id and q.state = 'declined');
  if v_n = 0 or v_n <> coalesce(array_length(p_people, 1), 0) then
    raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused';
  end if;
  select count(*)::int into v_coming from club_event_signup_people p where p.signup_id = p_signup and p.coming;
  insert into club_event_withdraw_requests(org_id, payment_id, signup_id, kind, everyone, adult_count, child_count)
  values (p_org, v_m.id, p_signup, v_kind, v_n = v_coming, v_adults, v_children)
  returning id into v_id;
  update club_event_signup_people set withdraw_request_id = v_id, updated_at = now() where id = any(p_people);
  return v_id;
end $$;
revoke all on function public.club_event_withdraw_ask(uuid, uuid, integer, uuid[]) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_ask(uuid, uuid, integer, uuid[]) to service_role;

-- What a yes would refund, worked the same way the yes works it (the answer window shows these figures): the ticked people's
-- ticket prices (never more than the tickets left), and their price-weighted share of the family's processing fee (the last
-- share takes the cents; never more than the fee left). A whole request returns what Refund and take off the list would.
create or replace function public.club_event_withdraw_quote(p_request uuid, p_fee boolean)
returns table(tickets int, fee int, tickets_tax int, fee_tax int, fee_share int, already int)
language plpgsql stable set search_path = public, pg_temp as $$
declare v_q public.club_event_withdraw_requests%rowtype; v_m public.club_event_payments%rowtype; v_left record; v_prices int;
  v_s record; v_p record; v_online boolean;
begin
  select * into v_q from club_event_withdraw_requests where id = p_request;
  select * into v_m from club_event_payments where id = v_q.payment_id;
  v_online := v_m.rail is not null and v_m.received_again_at is null;
  select * into v_left from club_event_refund_left(v_m);
  -- "$50.00 already refunded in Stripe on this sign-up" (ruling 7): what the club sent back in its own dashboard
  select coalesce(sum(r.amount_cents), 0)::int into already from club_event_refunds r
   where r.payment_id = v_m.id and r.reason = 'stripe_dashboard' and r.status in ('pending', 'succeeded');
  if v_q.everyone then
    tickets := v_left.tickets; fee := v_left.fee; fee_share := v_left.fee;
  else
    select coalesce(sum(case when p.is_child then v_m.child_cents else v_m.adult_cents end), 0)::int into v_prices
      from club_event_signup_people p where p.withdraw_request_id = v_q.id and p.coming;
    tickets := least(v_prices, v_left.tickets);
    fee_share := case when v_online and v_m.fee_payer = 'family' and v_m.total_cents > 0
                      then least(round(v_m.fee_cents::numeric * v_prices / v_m.total_cents)::int, v_left.fee) else 0 end;
    fee := case when p_fee or v_q.kind = 'moved' then fee_share else 0 end;
  end if;
  select * into v_s from club_event_refund_split(v_m, tickets, fee, null);
  tickets_tax := v_s.tickets_tax; fee_tax := v_s.fee_tax;
  return next;
end $$;
revoke all on function public.club_event_withdraw_quote(uuid, boolean) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_quote(uuid, boolean) to service_role;

-- ─── 12 · The club's answer ────────────────────────────────────────────────────────────────────────────────────────
-- Yes: the ticked people come off now and their answers are deleted at once (/legal 4B S4); the money goes back by its rail (card
-- and bank: pending, the code asks Stripe; a recorded payment: Refund by hand); nothing left to refund: no money moves and the
-- receipt is reissued now. A whole request: Refund and take off the list (ruling 8). No (never on a moved request): the door
-- stays closed for the people it named. Refused while another refund of this sign-up is still on its way (ES049).
-- Returns {requestId, answer, everyone, refundId, status, rail, amountCents}.
create or replace function public.club_event_withdraw_answer(p_org uuid, p_request uuid, p_yes boolean, p_fee boolean,
  p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_q public.club_event_withdraw_requests%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_quote record; v_ids uuid[]; v_res jsonb; v_signup uuid; v_name text := left(btrim(coalesce(p_actor_name, '')), 120);
begin
  if char_length(v_name) = 0 then raise exception 'club_event_withdraw_answer: who'; end if;
  select q.signup_id into v_signup from club_event_withdraw_requests q where q.id = p_request and q.org_id = p_org;
  if not found then raise exception using errcode = 'ES048', message = 'club_event_withdraw_answered'; end if;
  perform 1 from club_events e where e.id = (select s.event_id from club_event_signups s where s.id = v_signup) for update;
  perform 1 from club_event_signups s where s.id = v_signup for update;
  select * into v_q from club_event_withdraw_requests q where q.id = p_request for update;
  select * into v_m from club_event_payments m where m.id = v_q.payment_id for update;
  if v_q.state <> 'open' then raise exception using errcode = 'ES048', message = 'club_event_withdraw_answered'; end if;

  if not p_yes then
    if v_q.kind = 'moved' then raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused'; end if;
    update club_event_withdraw_requests set state = 'declined', answered_at = now(), answered_by = p_actor, answered_by_name = v_name
     where id = v_q.id;
    return jsonb_build_object('requestId', v_q.id, 'answer', 'no', 'everyone', v_q.everyone);
  end if;

  if v_q.everyone then
    -- ruling 8: Refund and take off the list (the fee back in full, no tick); the names stay under Refunded (mig 586).
    v_res := club_event_refund_take_off(p_org, v_signup, p_actor, v_name);
    update club_event_withdraw_requests set state = 'approved', answered_at = now(), answered_by = p_actor, answered_by_name = v_name,
           fee_ticked = true, closed_by = null, refund_id = nullif(v_res->>'refundId', '')::uuid
     where id = v_q.id;
    -- the people stay as they are on the sign-up the take-off ended (names under Refunded until the clean-up)
    return jsonb_build_object('requestId', v_q.id, 'answer', 'yes', 'everyone', true, 'refundId', v_res->'refundId',
      'status', v_res->'status', 'rail', v_res->'rail',
      'amountCents', coalesce((select amount_cents from club_event_refunds where id = nullif(v_res->>'refundId', '')::uuid), 0));
  end if;

  -- ▶ review 2026-12-02: the ask checked the money was the club's; a payment taken back since (a returned debit, a lost dispute), a
  -- sign-up off the list, or one the clean-up swept leaves nothing to refund. The club says no to close the request.
  if v_signup is null or v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
     or not exists (select 1 from club_event_signups s where s.id = v_signup and s.state = 'coming') then
    raise exception using errcode = 'ES050', message = 'club_event_withdraw_payment_gone';
  end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.reason <> 'late_payment'
              and r.status in ('waiting', 'pending', 'by_hand')) then
    raise exception using errcode = 'ES049', message = 'club_event_refund_under_way';
  end if;
  select * into v_quote from club_event_withdraw_quote(v_q.id, coalesce(p_fee, false));
  if v_quote.tickets + v_quote.fee > 0 then
    v_r := club_event_refund_open_parts(v_m, 'withdraw', v_quote.tickets, v_quote.fee, p_actor, v_name);
  end if;
  select array_agg(p.id) into v_ids from club_event_signup_people p where p.withdraw_request_id = v_q.id and p.coming;
  -- /legal 4B S4: a person who comes off keeps no answers (health included); the name rides the sign-up's clock.
  delete from club_form_answers a where a.subject_table = 'club_event_signup_people' and a.subject_id = any(v_ids);
  update club_event_signup_people set coming = false, withdrawn_at = now(), updated_at = now() where id = any(v_ids);
  update club_event_withdraw_requests set state = 'approved', answered_at = now(), answered_by = p_actor, answered_by_name = v_name,
         fee_ticked = (v_quote.fee > 0), refund_id = v_r.id
   where id = v_q.id;
  if v_r.id is null then perform club_event_receipt_reissue(v_m.id, null); end if;
  return jsonb_build_object('requestId', v_q.id, 'answer', 'yes', 'everyone', false, 'refundId', v_r.id, 'status',
    coalesce(v_r.status, 'nothing'), 'rail', v_r.rail, 'amountCents', coalesce(v_r.amount_cents, 0));
end $$;
revoke all on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text) to service_role;

commit;

notify pgrst, 'reload schema';
