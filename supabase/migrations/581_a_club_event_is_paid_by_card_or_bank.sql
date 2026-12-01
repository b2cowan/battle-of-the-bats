-- 581 · A club event is paid by card or bank debit at sign-up (Board Ready Stage 5 Part 4 Session 3, 2026-12-01).
--
-- Plan of record: docs/projects/active/BOARD_READY_PLAN.md Stage 5, "Part 4 Session 1" rulings 1, 3, 7, 8, 12 and 13 and
-- "Part 4 Session 3 started 2026-12-01" (three owner rulings). Reviews: docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md
-- and docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md.
--
-- A club whose payouts are connected (a "card club", decided by the code) takes its event sign-ups paid at the press, by card
-- or bank debit. The spots are held FIRST (/legal must-have 4): the sign-up is placed and held 36 minutes (Stripe's page lives
-- 32 of them; the rest is the webhook's slack), then the page opens. What lands:
--
--   · in time (the hold still stands, or the bank debit is clearing): the payment record is paid and the club's books get the
--     lines /accounting set (the tickets, the passed-on fee when it carries tax, GST/HST collected, Payment processing);
--   · late (the hold ran out, the family left the page, the event was cancelled): nothing is booked as tickets, the record is
--     not a sign-up, and a refund in full is opened for the code to make (ruling 7), returning our own fee (ruling 13);
--     Stripe's kept fee is the club's one Payment processing line once Stripe has refunded.
--
-- A bank debit that finished Stripe's page is CLEARING: its spots stay held; a failed one releases them with its own email.
-- An abandoned card or bank page's sign-up (its names and answers) is deleted when its hold ends (ruling 1: "within a day").
--
-- Also here: the online_payments `event` flow (its check, shape, guard and one-per-record index), and the event arm of the
-- shared money functions an unknown flow fell through (the cost line, its lock, the reversal of a lost dispute or a bank
-- debit reversed after it cleared). The Club events heading gains its Payment processing item, and is made at the club's first
-- priced save (walk §603 call 1; the code calls club_event_money_word).
--
-- Errors: ES038 the club records no payment by hand on a card or bank sign-up; ES039 a payment page can't open on this record.
-- Shared payment code live today: online_payments_guard, online_payment_cost_out, online_payment_lock_for_cost and
-- online_payment_reverse are re-created with one event arm each (marked ▶ 581); every other flow reads as before.

begin;

-- ─── 1 · The money record learns the card ───────────────────────────────────────────────────────────────────────────

alter table public.club_event_payments add column if not exists rail text;
alter table public.club_event_payments add column if not exists fee_payer text;
alter table public.club_event_payments add column if not exists fee_cents integer not null default 0;
alter table public.club_event_payments add column if not exists fee_tax_cents integer not null default 0;
alter table public.club_event_payments add column if not exists online_payment_id uuid;
alter table public.club_event_payments add column if not exists tickets_entry_id uuid references public.accounting_entries(id) on delete set null;
alter table public.club_event_payments add column if not exists fee_entry_id uuid references public.accounting_entries(id) on delete set null;
alter table public.club_event_payments add column if not exists tax_entry_id uuid references public.accounting_entries(id) on delete set null;
alter table public.club_event_payments add column if not exists cost_entry_id uuid references public.accounting_entries(id) on delete set null;
alter table public.club_event_payments add column if not exists copy_emailed_at timestamptz;
alter table public.club_event_payments add column if not exists cleared_emailed_at timestamptz;
alter table public.club_event_payments add column if not exists reversed_at timestamptz;
alter table public.club_event_payments add column if not exists reversal_entry_ids uuid[];

alter table public.club_event_payments alter column how_to_pay drop not null;

alter table public.club_event_payments drop constraint if exists club_event_payments_state_check;
alter table public.club_event_payments add constraint club_event_payments_state_check
  check (state in ('held', 'clearing', 'paid', 'released', 'ended'));
alter table public.club_event_payments drop constraint if exists club_event_payments_paid_method_check;
alter table public.club_event_payments add constraint club_event_payments_paid_method_check
  check (paid_method is null or paid_method in ('etransfer', 'cash', 'cheque', 'other', 'card', 'bank_debit'));
alter table public.club_event_payments drop constraint if exists club_event_payments_ended_by_check;
alter table public.club_event_payments add constraint club_event_payments_ended_by_check
  check (ended_by is null or ended_by in ('family', 'club', 'nothing_owed', 'unpaid'));
alter table public.club_event_payments drop constraint if exists club_event_payments_rail_check;
alter table public.club_event_payments add constraint club_event_payments_rail_check
  check (rail is null or rail in ('card', 'bank_debit'));
alter table public.club_event_payments drop constraint if exists club_event_payments_online_whole;
alter table public.club_event_payments add constraint club_event_payments_online_whole check (
  (rail is null) = (fee_payer is null)
  and (fee_payer is null or fee_payer in ('family', 'club'))
  -- A record the club is paid for directly says how; one paid online needs no How families pay.
  and (rail is not null or how_to_pay is not null)
  and (rail is not null or (fee_cents = 0 and fee_tax_cents = 0 and online_payment_id is null))
  and fee_cents >= 0 and fee_tax_cents >= 0 and fee_tax_cents <= fee_cents
  -- The fee's GST/HST only when the family pays it on a taxable sign-up (/accounting 2026-12-01 Q1).
  and (fee_tax_cents = 0 or (tax_class = 'taxable' and fee_payer = 'family'))
  and (state <> 'clearing' or rail = 'bank_debit')
  and (paid_method is null or rail is null or paid_method = rail)
  and (rail is null or paid_method is null or paid_method in ('card', 'bank_debit')));
create unique index if not exists club_event_payments_online_uniq on public.club_event_payments (online_payment_id)
  where online_payment_id is not null;
-- The server stamps the two emails it sends once (claimed first, released when a send didn't go); every money column stays
-- the functions' alone (mig 578's grants: select only).
grant update (copy_emailed_at, cleared_emailed_at) on public.club_event_payments to service_role;

comment on column public.club_event_payments.rail is
  'Paid online at the press (mig 581, Part 4 ruling 3): card or bank_debit — a club whose payouts are connected offers only that. NULL: the family pays the club directly and the club marks it received (mig 578).';
comment on column public.club_event_payments.fee_payer is
  'Who paid the processing fee on an online sign-up, frozen at the press from the club''s Payouts choice (family | club). NULL off line.';
comment on column public.club_event_payments.fee_cents is
  'The processing fee in cents, whoever pays it (lib/online-payment-fee.ts on the tickets total, the button pressed). Frozen at the press. 0 off line.';
comment on column public.club_event_payments.fee_tax_cents is
  'The GST/HST INSIDE a family-paid fee on a taxable sign-up (/accounting 2026-12-01 Q1: the tax on the whole charge worked once, club_event_tax_inside, less the tickets'' tax already kept). 0 otherwise.';
comment on column public.club_event_payments.online_payment_id is
  'The online payment opened for this record (one per record: a second try is a new sign-up).';
comment on column public.club_event_payments.copy_emailed_at is
  'The family''s copy ("Signed up and paid" / "Signed up, payment clearing") sent (claimed first; a send that didn''t go releases it).';
comment on column public.club_event_payments.cleared_emailed_at is 'The one-line "Payment cleared" email sent (a bank debit, owner ruling 2026-12-01).';
comment on column public.club_event_payments.reversed_at is
  'A lost card dispute, or a bank debit the bank reversed after it cleared, took this payment back (mig 581): its lines were reversed by visible expense lines (reversal_entry_ids). Cleared again when a dispute is won after it was lost.';

-- ─── 2 · The Club events heading's Payment processing item (ruling 30, /accounting) ────────────────────────────────

alter table public.club_event_money_words add column if not exists processing_item_id uuid references public.budget_items(id);
comment on table public.club_event_money_words is
  'The club''s books heading "Club events" with its items Event tickets and Payment processing (ruling 30). Made at the club''s first priced save (walk §603 call 1, mig 581) or its first Mark received — never seeded, so no club is offered it before paid events open. Its tax is the shipped "GST/HST collected" category key. NO ACTION keys, as league_season_fee_words: the words can''t be deleted while event money files under them.';

drop function if exists public.club_event_money_word(uuid);
create function public.club_event_money_word(p_org uuid)
returns table(category_id uuid, tickets_item_id uuid, processing_item_id uuid)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  select w.category_id, w.tickets_item_id, w.processing_item_id into category_id, tickets_item_id, processing_item_id
    from club_event_money_words w where w.org_id = p_org;
  if processing_item_id is not null then return next; return; end if;
  perform pg_advisory_xact_lock(hashtextextended('club_event_money_word:' || p_org::text, 0));
  select w.category_id, w.tickets_item_id, w.processing_item_id into category_id, tickets_item_id, processing_item_id
    from club_event_money_words w where w.org_id = p_org;
  if processing_item_id is not null then return next; return; end if;

  if category_id is null then
    select c.id into category_id from budget_categories c
     where c.org_id = p_org and c.scope = 'org' and c.team_id is null and lower(c.name) = 'club events'
     order by c.created_at limit 1;
    if category_id is null then
      insert into budget_categories(org_id, name, scope, is_default) values (p_org, 'Club events', 'org', false)
      returning id into category_id;
    end if;
  end if;
  if tickets_item_id is null then
    select i.id into tickets_item_id from budget_items i
     where i.category_id = club_event_money_word.category_id and i.direction = 'in' and lower(i.name) = 'event tickets' limit 1;
    if tickets_item_id is null then
      insert into budget_items(category_id, org_id, name, direction, actual_source, is_default)
      values (category_id, p_org, 'Event tickets', 'in', 'typed', false) returning id into tickets_item_id;
    end if;
  end if;
  select i.id into processing_item_id from budget_items i
   where i.category_id = club_event_money_word.category_id and i.direction = 'out' and lower(i.name) = 'payment processing' limit 1;
  if processing_item_id is null then
    insert into budget_items(category_id, org_id, name, direction, actual_source, is_default)
    values (category_id, p_org, 'Payment processing', 'out', 'typed', false) returning id into processing_item_id;
  end if;
  insert into club_event_money_words(org_id, category_id, tickets_item_id, processing_item_id)
  values (p_org, category_id, tickets_item_id, processing_item_id)
  on conflict (org_id) do update set processing_item_id = excluded.processing_item_id;
  return next;
end $$;
revoke all on function public.club_event_money_word(uuid) from public, anon, authenticated;
grant execute on function public.club_event_money_word(uuid) to service_role;

-- ─── 3 · The online payment's event flow ────────────────────────────────────────────────────────────────────────────

-- NO ACTION both ways (not RESTRICT): an organization's cascade removes both rows in one statement.
alter table public.online_payments add column if not exists club_event_payment_id uuid references public.club_event_payments(id);
comment on column public.online_payments.club_event_payment_id is
  'A flow = event payment (mig 581): the paid club event sign-up''s money record it pays. NULL on every other flow.';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'club_event_payments_online_payment_id_fkey') then
    alter table public.club_event_payments add constraint club_event_payments_online_payment_id_fkey
      foreign key (online_payment_id) references public.online_payments(id);
  end if;
end $$;

ALTER TABLE public.online_payments DROP CONSTRAINT IF EXISTS online_payments_flow_chk;
ALTER TABLE public.online_payments ADD CONSTRAINT online_payments_flow_chk CHECK (flow IN ('tournament_team', 'league_signup', 'sponsorship', 'event'));
ALTER TABLE public.online_payments DROP CONSTRAINT IF EXISTS online_payments_flow_shape_chk;
ALTER TABLE public.online_payments ADD CONSTRAINT online_payments_flow_shape_chk CHECK (
  (flow = 'tournament_team' AND season_id IS NULL AND signup_key IS NULL AND sponsor_deal_id IS NULL
     AND sponsor_fee_tax IS NULL AND sponsor_invoice IS NULL AND club_event_payment_id IS NULL)
  OR (flow = 'league_signup' AND tournament_id IS NULL AND team_id IS NULL AND signup_key IS NOT NULL
     AND char_length(signup_key) BETWEEN 1 AND 64 AND scope = 'full' AND sponsor_deal_id IS NULL
     AND sponsor_fee_tax IS NULL AND sponsor_invoice IS NULL AND club_event_payment_id IS NULL)
  OR (flow = 'sponsorship' AND tournament_id IS NULL AND team_id IS NULL AND season_id IS NULL AND signup_key IS NULL
     AND scope = 'full' AND rail = 'card' AND club_event_payment_id IS NULL
     AND (sponsor_fee_tax IS NULL OR (sponsor_fee_tax >= 0 AND fee_payer = 'family'))
     AND (sponsor_invoice IS NULL OR jsonb_typeof(sponsor_invoice) = 'object'))
  -- ▶ 581: a club event sign-up, card or bank debit, the whole amount.
  OR (flow = 'event' AND tournament_id IS NULL AND team_id IS NULL AND season_id IS NULL AND signup_key IS NULL
     AND sponsor_deal_id IS NULL AND sponsor_fee_tax IS NULL AND sponsor_invoice IS NULL AND scope = 'full'
     AND club_event_payment_id IS NOT NULL));
CREATE UNIQUE INDEX IF NOT EXISTS online_payments_one_per_event_record ON public.online_payments(club_event_payment_id)
  WHERE club_event_payment_id IS NOT NULL;

-- Mig 580's guard with the event arm (marked ▶ 581).
CREATE OR REPLACE FUNCTION public.online_payments_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  IF coalesce(current_setting('flhq.online_payment_write', true), 'off') = 'on' THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'open' OR NEW.paid_at IS NOT NULL OR NEW.landed_at IS NOT NULL OR NEW.receipt_no IS NOT NULL
       OR NEW.stripe_payment_intent_id IS NOT NULL OR NEW.processing_cost_entry_id IS NOT NULL
       OR NEW.bank_last4 IS NOT NULL OR NEW.clearing_at IS NOT NULL OR NEW.returned_at IS NOT NULL
       OR NEW.return_reason IS NOT NULL OR NEW.return_detail IS NOT NULL OR NEW.reversed_at IS NOT NULL
       OR NEW.stripe_dispute_id IS NOT NULL OR NEW.over_amount IS NOT NULL OR NEW.over_whole IS NOT NULL
       OR NEW.stripe_fee_amount IS NOT NULL OR NEW.stripe_extra_entry_id IS NOT NULL
       OR NEW.dispute_fee_entry_id IS NOT NULL OR NEW.reversal_fee_entry_id IS NOT NULL THEN
      RAISE EXCEPTION 'An online payment starts open; Stripe''s answer records the rest.';
    END IF;
    IF (NEW.flow = 'tournament_team' AND (NEW.team_id IS NULL OR NEW.tournament_id IS NULL))
       OR (NEW.flow = 'league_signup' AND NEW.season_id IS NULL)
       OR (NEW.flow = 'sponsorship' AND NEW.sponsor_deal_id IS NULL)              -- ▶ 530
       OR (NEW.flow = 'event' AND NEW.club_event_payment_id IS NULL) THEN          -- ▶ 581
      RAISE EXCEPTION 'An online payment opens on what it pays for.';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.base_amount IS DISTINCT FROM OLD.base_amount OR NEW.fee_amount IS DISTINCT FROM OLD.fee_amount
     OR NEW.application_fee_amount IS DISTINCT FROM OLD.application_fee_amount
     OR NEW.stripe_fee_amount IS DISTINCT FROM OLD.stripe_fee_amount
     OR NEW.stripe_extra_entry_id IS DISTINCT FROM OLD.stripe_extra_entry_id
     OR NEW.dispute_fee_entry_id IS DISTINCT FROM OLD.dispute_fee_entry_id
     OR NEW.reversal_fee_entry_id IS DISTINCT FROM OLD.reversal_fee_entry_id
     OR NEW.total_amount IS DISTINCT FROM OLD.total_amount OR NEW.fee_payer IS DISTINCT FROM OLD.fee_payer
     OR NEW.fee_pct IS DISTINCT FROM OLD.fee_pct OR NEW.fee_flat IS DISTINCT FROM OLD.fee_flat
     OR NEW.org_id IS DISTINCT FROM OLD.org_id OR NEW.stripe_account_id IS DISTINCT FROM OLD.stripe_account_id
     OR NEW.flow IS DISTINCT FROM OLD.flow OR NEW.scope IS DISTINCT FROM OLD.scope OR NEW.livemode IS DISTINCT FROM OLD.livemode
     OR NEW.rail IS DISTINCT FROM OLD.rail
     OR NEW.stripe_checkout_session_id IS DISTINCT FROM OLD.stripe_checkout_session_id
     OR NEW.stripe_payment_intent_id IS DISTINCT FROM OLD.stripe_payment_intent_id
     OR NEW.stripe_charge_id IS DISTINCT FROM OLD.stripe_charge_id OR NEW.receipt_no IS DISTINCT FROM OLD.receipt_no
     OR NEW.landed_at IS DISTINCT FROM OLD.landed_at OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
     OR NEW.paid_on IS DISTINCT FROM OLD.paid_on OR NEW.processing_cost_entry_id IS DISTINCT FROM OLD.processing_cost_entry_id
     OR NEW.signup_key IS DISTINCT FROM OLD.signup_key
     OR NEW.bank_last4 IS DISTINCT FROM OLD.bank_last4 OR NEW.clearing_at IS DISTINCT FROM OLD.clearing_at
     OR NEW.returned_at IS DISTINCT FROM OLD.returned_at OR NEW.return_reason IS DISTINCT FROM OLD.return_reason
     OR NEW.return_detail IS DISTINCT FROM OLD.return_detail OR NEW.reversed_at IS DISTINCT FROM OLD.reversed_at
     OR NEW.stripe_dispute_id IS DISTINCT FROM OLD.stripe_dispute_id
     OR NEW.over_amount IS DISTINCT FROM OLD.over_amount OR NEW.over_whole IS DISTINCT FROM OLD.over_whole
     OR NEW.refund_policy IS DISTINCT FROM OLD.refund_policy                                        -- ▶ 580
     OR NEW.club_event_payment_id IS DISTINCT FROM OLD.club_event_payment_id                        -- ▶ 581
     OR NEW.sponsor_fee_tax IS DISTINCT FROM OLD.sponsor_fee_tax                                    -- ▶ 530
     OR NEW.sponsor_invoice IS DISTINCT FROM OLD.sponsor_invoice                                    -- ▶ 530
     OR (NEW.sponsor_deal_id IS DISTINCT FROM OLD.sponsor_deal_id AND NEW.sponsor_deal_id IS NOT NULL) -- ▶ 530
     OR (NEW.team_id IS DISTINCT FROM OLD.team_id AND NEW.team_id IS NOT NULL)
     OR (NEW.tournament_id IS DISTINCT FROM OLD.tournament_id AND NEW.tournament_id IS NOT NULL)
     OR (NEW.season_id IS DISTINCT FROM OLD.season_id AND NEW.season_id IS NOT NULL)
     OR (NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status = 'open' AND NEW.status = 'expired')) THEN
    RAISE EXCEPTION 'An online payment changes only through its landing or its refund.';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.online_payments_guard() FROM PUBLIC, anon, authenticated;

-- ─── 4 · The refund FieldLogicHQ makes itself: a payment that arrived after its spots were gone (ruling 7) ──────────

create table if not exists public.club_event_refunds (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations(id) on delete cascade,
  payment_id         uuid not null references public.club_event_payments(id) on delete cascade,
  online_payment_id  uuid not null references public.online_payments(id) on delete cascade,
  -- Session 4 widens this (the club's refunds); Session 3 makes only the late-payment one.
  reason             text not null check (reason in ('late_payment')),
  -- The whole charge, the family's processing fee included (ruling 7, /legal: "in full").
  amount_cents       integer not null check (amount_cents > 0),
  status             text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  stripe_refund_id   text,
  -- Ruling 13: our application fee comes back on this refund (Stripe's application-fee refund), recorded for ruling 12's
  -- fee record, which is not built (its credit record is written there, from these columns).
  fee_returned_cents integer check (fee_returned_cents is null or fee_returned_cents >= 0),
  stripe_fee_refund_id text,
  fee_return_error   text check (fee_return_error is null or char_length(fee_return_error) <= 300),
  -- Stripe keeps its own fee on a refund: the club's cost, one Payment processing line once the refund succeeded.
  stripe_kept_cents  integer check (stripe_kept_cents is null or stripe_kept_cents >= 0),
  cost_entry_id      uuid references public.accounting_entries(id) on delete set null,
  failure_reason     text check (failure_reason is null or char_length(failure_reason) <= 300),
  refunded_on        date,
  payer_emailed_at   timestamptz,
  owners_told_at     timestamptz,
  -- A refund Stripe refused, or one that failed after it was accepted: its OWN claim (owners asked to refund by hand, the payer
  -- told to expect it from the club), so an earlier "refunded" notice never silences it (/legal after-build MUST 4).
  failure_told_at    timestamptz,
  livemode           boolean not null default false,
  created_at         timestamptz not null default now(),
  succeeded_at       timestamptz,
  failed_at          timestamptz,
  constraint club_event_refunds_settled check ((status = 'succeeded') = (succeeded_at is not null)
    and (status <> 'failed' or failed_at is not null) and (succeeded_at is null) = (refunded_on is null))
);
alter table public.club_event_refunds add column if not exists failure_told_at timestamptz;
create unique index if not exists club_event_refunds_late_uniq on public.club_event_refunds (online_payment_id) where reason = 'late_payment';
create unique index if not exists club_event_refunds_stripe_uniq on public.club_event_refunds (stripe_refund_id) where stripe_refund_id is not null;
create index if not exists club_event_refunds_org_idx on public.club_event_refunds (org_id, created_at);
create index if not exists club_event_refunds_payment_idx on public.club_event_refunds (payment_id);
alter table public.club_event_refunds enable row level security;
revoke all on public.club_event_refunds from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_refunds — read-only to the server, plus the two email stamps and Stripe's ids on a pending refund; every other write is a club_event_* function (mig 581)
grant select on public.club_event_refunds to service_role;
grant update (payer_emailed_at, owners_told_at, failure_told_at, stripe_refund_id, stripe_fee_refund_id, fee_returned_cents, fee_return_error) on public.club_event_refunds to service_role;
comment on table public.club_event_refunds is
  'A refund of a club event payment (mig 581). Session 3: only the one FieldLogicHQ makes itself — a card or bank payment that arrived after its spots were gone (released, left, or the event cancelled), refunded in full including the family''s processing fee, our application fee returned (ruling 13), Stripe''s kept fee the club''s one Payment processing line. Never a sign-up: no tickets, tax, credit note or receipt. Session 4 adds the club''s own refunds.';

-- ─── 5 · The shared money lines, with the event's book (▶ 581) ──────────────────────────────────────────────────────

-- A money-out line on the club's general book under Club events › Payment processing, naming the event (never a person).
create or replace function public.club_event_cost_out(p_org uuid, p_payment uuid, p_day date, p_description text, p_amount numeric, p_method text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_cat uuid; v_item uuid; v_id uuid;
begin
  if p_amount is null or p_amount <= 0 or p_day is null then raise exception 'A money-out line needs a positive amount and day'; end if;
  select w.category_id, w.processing_item_id into v_cat, v_item from club_event_money_word(p_org) w;
  insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
    source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method)
  values (club_general_ledger(p_org), p_day, left(p_description, 500), round(p_amount, 2), 'expense', 'posted', null,
    'club_event', p_payment, null, v_cat, v_item, p_method)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.club_event_cost_out(uuid, uuid, date, text, numeric, text) from public, anon, authenticated;

-- "Year-end banquet, Jun 26, 2027": the event and its day, the words every event line uses (mig 578's).
create or replace function public.club_event_line_name(p_m public.club_event_payments)
returns text language sql immutable set search_path = public, pg_temp as $$
  select left(p_m.event_name, 160) || ', ' || to_char(p_m.event_starts_on, 'Mon FMDD, YYYY')
$$;
revoke all on function public.club_event_line_name(public.club_event_payments) from public, anon, authenticated;

-- Mig 530's shared cost line, with the event's book (▶ 581): Stripe's extra, a dispute's fee, a returned debit's fee and a
-- reversal's fee on an event payment go under Club events › Payment processing.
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
  IF NOT tournament_fee_book_on(v_op.tournament_id) THEN RETURN NULL; END IF;
  RETURN online_payment_post_out(v_op.tournament_id, 'Payment processing', v_day, p_description, p_amount, v_op.id, NULL, v_method);
END $$;
REVOKE ALL ON FUNCTION public.online_payment_cost_out(uuid, date, text, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_cost_out(uuid, date, text, numeric) TO service_role;

-- Mig 530's locks, with the event record's (▶ 581): record → payment, the order every event money writer takes.
CREATE OR REPLACE FUNCTION public.online_payment_lock_for_cost(p_op uuid)
RETURNS public.online_payments LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_op public.online_payments%ROWTYPE;
BEGIN
  SELECT * INTO v_op FROM online_payments WHERE id = p_op;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  IF v_op.tournament_id IS NOT NULL THEN PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR NO KEY UPDATE; END IF;
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  IF v_op.season_id IS NOT NULL THEN PERFORM 1 FROM league_seasons s WHERE s.id = v_op.season_id FOR NO KEY UPDATE; END IF;
  IF v_op.sponsor_deal_id IS NOT NULL THEN PERFORM 1 FROM club_sponsor_deals d WHERE d.id = v_op.sponsor_deal_id FOR UPDATE; END IF; -- ▶ 530
  IF v_op.club_event_payment_id IS NOT NULL THEN PERFORM 1 FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE; END IF; -- ▶ 581
  SELECT * INTO v_op FROM online_payments WHERE id = p_op FOR UPDATE;
  RETURN v_op;
END $$;
REVOKE ALL ON FUNCTION public.online_payment_lock_for_cost(uuid) FROM PUBLIC, anon, authenticated;

-- Mig 501's reversal with the event arm (▶ 581): a lost card dispute or a bank debit reversed after it cleared takes the
-- event payment back by visible expense lines (mig 532's shape: never a void, no credit note) — the tickets (with a passed-on
-- fee's income) under Club events › Event tickets and the tax under GST/HST collected. The Payment processing cost stands; a
-- family-paid fee that was never booked becomes the club's cost through 501 (f) below, as for every flow.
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
    IF v_m.id IS NOT NULL AND v_m.state = 'paid' AND v_m.reversed_at IS NULL THEN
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

-- A dispute WON after it was lost (online_payment_dispute_apply reads the payment as paid again): the event's lines come back
-- beside the "Dispute lost" ones, nothing deleted. Called by the code after the dispute is applied; idempotent.
create or replace function public.club_event_dispute_won(p_online_payment uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_e record;
  v_today date := (now() at time zone 'America/Toronto')::date;
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' or v_op.status = 'reversed' then return false; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  if not found or v_m.reversed_at is null then return false; end if;
  for v_e in select * from accounting_entries e where e.id = any (v_m.reversal_entry_ids) loop
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_e.ledger_id, v_today, 'Dispute won · ' || club_event_line_name(v_m), v_e.amount, 'income', 'posted', v_e.category,
      'club_event', v_m.id, null, v_e.budget_category_id, v_e.budget_item_id, v_e.payment_method, v_e.notes);
  end loop;
  update club_event_payments set reversed_at = null, reversal_entry_ids = null, updated_at = now() where id = v_m.id;
  return true;
end $$;
revoke all on function public.club_event_dispute_won(uuid) from public, anon, authenticated;
grant execute on function public.club_event_dispute_won(uuid) to service_role;

-- ─── 6 · The event's money guard, with clearing (▶ 581) ──────────────────────────────────────────────────────────────
-- Mig 578's, plus: a clearing debit counts as money that moved (delete, paid to free and cancel are refused while it clears;
-- its landing would otherwise arrive on a cancelled event), and money that moved online keeps the event even once refunded.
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
     where m.event_id = new.id and m.state in ('paid', 'clearing');
    if v_n > 0 then raise exception using errcode = 'ES022', message = 'club_event_paid_signups', detail = v_n::text; end if;
  end if;
  return new;
end $$;
revoke all on function public.club_events_money_guard() from public, anon, authenticated;

-- ─── 7 · Signing up, paid at the press (▶ 581 on mig 580's) ─────────────────────────────────────────────────────────
-- p_paid gains, for a card club: rail ('card' | 'bank_debit', the button pressed), feePayer ('family' | 'club', the club's
-- Payouts choice), feeCents (the code's fee on THIS total and rail: lib/online-payment-fee.ts) and expectCharge (the cents on
-- the button the family pressed). The charge and the fee's tax are worked here, inside the lock (ES014 when the button read
-- otherwise), and frozen on the record. An online sign-up needs no How families pay; it is held 36 minutes (Stripe's page lives
-- 32: the rest is the webhook's slack, owner build choice 2026-12-01), never for the club's days.
create or replace function public.club_event_signup_place(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_people jsonb, p_answers jsonb, p_paid jsonb
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event public.club_events%rowtype;
  v_form uuid; v_sub uuid; v_signup uuid;
  v_want int := jsonb_array_length(coalesce(p_people, '[]'::jsonb));
  v_left int;
  v_p jsonb; v_a jsonb; v_q record; v_pos int := 0; v_person uuid;
  v_ids uuid[] := '{}';
  v_email text := lower(btrim(p_contact->>'email'));
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_adults int; v_children int; v_ua int; v_uc int; v_total int := 0;
  v_reg boolean := false; v_from date; v_number text; v_class text; v_bp int; v_tax_name text; v_tax int := 0;
  v_policy text; v_seller text; v_own text;
  v_rail text := nullif(p_paid->>'rail', ''); v_payer text; v_fee int := 0; v_fee_tax int := 0; v_charge int; -- ▶ 581
begin
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found or not v_event.signups_on or v_event.shown_to <> 'everyone' or v_event.cancelled_at is not null
     or now() >= club_event_signups_close_at(v_event)
     or (v_event.price_kind <> 'free' and p_paid is null) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  if v_want < 1 or v_want > 50 then
    raise exception 'club_event_signup_place: 1 to 50 people';
  end if;
  if v_event.signup_spots is not null then
    v_left := v_event.signup_spots - club_event_people_coming(p_event);
    if v_want > v_left then
      raise exception using errcode = 'ES002', message = 'club_event_full', detail = greatest(v_left, 0)::text;
    end if;
  end if;

  if v_event.price_kind <> 'free' then
    select count(*) filter (where not (x->>'child')::boolean), count(*) filter (where (x->>'child')::boolean)
      into v_adults, v_children from jsonb_array_elements(p_people) x;
    v_ua := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_adult_cents end;
    v_uc := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_child_cents end;
    v_total := v_adults * v_ua + v_children * v_uc;
  end if;
  if v_total > 0 then
    select r.policy into v_policy from club_refund_policies r where r.org_id = p_org;
    if v_policy is not null and coalesce((p_paid->>'useEventWords')::boolean, false) then
      select w.words into v_own from club_refund_source_words w where w.org_id = p_org and w.source = 'event';
      v_policy := coalesce(v_own, v_policy);
    end if;
    select s.gst_hst_registered, s.gst_hst_registered_from, s.gst_hst_number into v_reg, v_from, v_number
      from club_sponsorship_settings s where s.org_id = p_org;
    v_reg := coalesce(v_reg, false) and v_from is not null and v_from <= v_today;
    v_class := case when not v_reg then 'none' when v_event.tax_class = 'taxable' then 'taxable' else 'exempt' end;
    if v_class = 'taxable' then
      v_bp := nullif(p_paid->>'taxRateBp', '')::int;
      v_tax_name := p_paid->>'taxName';
      if v_bp is null or v_bp < 1 or coalesce(v_tax_name, '') not in ('GST', 'HST') then
        raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'tax';
      end if;
      v_tax := club_event_tax_inside(v_total, v_bp);
    end if;
    if v_policy is null then raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'policy'; end if;
    if v_rail is null and nullif(btrim(v_event.how_to_pay), '') is null then
      raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'how_to_pay';
    end if;
    select o.name into v_seller from organizations o where o.id = p_org;
    -- ▶ 581: paid at the press. The fee's tax sits INSIDE a family-paid fee on a taxable sign-up: the tax on the whole charge
    -- worked once, less the tickets' own (/accounting 2026-12-01 Q1).
    if v_rail is not null then
      if v_rail not in ('card', 'bank_debit') then raise exception 'club_event_signup_place: card or bank_debit'; end if;
      v_payer := p_paid->>'feePayer';
      v_fee := nullif(p_paid->>'feeCents', '')::int;
      if v_payer not in ('family', 'club') or v_fee is null or v_fee < 1 then
        raise exception 'club_event_signup_place: an online sign-up carries its fee';
      end if;
      v_charge := v_total + case when v_payer = 'family' then v_fee else 0 end;
      if v_payer = 'family' and v_class = 'taxable' then v_fee_tax := club_event_tax_inside(v_charge, v_bp) - v_tax; end if;
      if nullif(p_paid->>'expectCharge', '')::int is distinct from v_charge then
        raise exception using errcode = 'ES014', message = 'club_event_price_changed';
      end if;
    end if;
  end if;
  if p_paid ? 'expectTotal' and (nullif(p_paid->>'expectTotal', '')::int is distinct from v_total
                                 or coalesce(nullif(p_paid->>'expectTax', '')::int, 0) <> v_tax) then
    raise exception using errcode = 'ES014', message = 'club_event_price_changed';
  end if;
  if v_total > 0 and p_paid ? 'expectPolicy'
     and btrim(coalesce(p_paid->>'expectPolicy', ''), E' \t\r\n') is distinct from btrim(v_policy, E' \t\r\n') then
    raise exception using errcode = 'ES015', message = 'club_event_refund_words_changed';
  end if;

  v_form := club_form_for_event(p_org, p_event);
  insert into club_form_submissions (org_id, form_id, ref, guardian_email)
  values (p_org, v_form, p_ref, v_email)
  returning id into v_sub;

  insert into club_event_signups (org_id, event_id, submission_id, ref, contact_name, contact_email)
  values (p_org, p_event, v_sub, p_ref, btrim(p_contact->>'name'), v_email)
  returning id into v_signup;

  for v_p in select x from jsonb_array_elements(p_people) x loop
    v_pos := v_pos + 1;
    insert into club_event_signup_people (org_id, event_id, signup_id, first_name, last_name, is_child, position)
    values (p_org, p_event, v_signup, btrim(v_p->>'firstName'), btrim(v_p->>'lastName'), (v_p->>'child')::boolean, v_pos)
    returning id into v_person;
    v_ids := v_ids || v_person;
  end loop;

  for v_a in select x from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) x loop
    select q.id, q.asked into v_q from club_form_questions q
     where q.id = (v_a->>'questionId')::uuid and q.form_id = v_form and q.archived_at is null;
    if not found then raise exception using errcode = 'CF001', message = 'club_form_question_gone'; end if;
    v_person := case when v_q.asked = 'per_subject' then v_ids[(v_a->>'person')::int] end;
    if v_q.asked = 'per_subject' and v_person is null then
      raise exception 'club_event_signup_place: a For each person answer names no person';
    end if;
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id,
                                   value_text, value_choice_ids, value_bool, value_date)
    select p_org, v_form, v_q.id, v_sub,
           case when v_person is null then null else 'club_event_signup_people' end, v_person,
           v.value_text, v.value_choice_ids, v.value_bool, v.value_date
      from club_form_answer_value(v_a) v;
  end loop;

  if v_total > 0 then
    insert into club_event_payments (org_id, event_id, signup_id, event_name, event_starts_on, ref, contact_name, contact_email,
      price_kind, adult_count, child_count, adult_cents, child_cents, total_cents,
      tax_class, tax_name, tax_rate_bp, tax_cents, tax_number, seller_name, refund_policy, refund_fixed_line, how_to_pay, held_until,
      rail, fee_payer, fee_cents, fee_tax_cents)
    values (p_org, p_event, v_signup, v_event.name, v_event.starts_on, p_ref, btrim(p_contact->>'name'), v_email,
      v_event.price_kind, v_adults, v_children, v_ua, v_uc, v_total,
      v_class, v_tax_name, v_bp, v_tax, case when v_class = 'none' then null else v_number end, v_seller, v_policy,
      nullif(left(btrim(coalesce(p_paid->>'fixedLine', '')), 400), ''),
      case when v_rail is null then btrim(v_event.how_to_pay) end,
      case when v_rail is not null then now() + interval '36 minutes'
           else least(((v_today + v_event.hold_days + 1)::timestamp at time zone 'America/Toronto'), club_event_signups_close_at(v_event)) end,
      v_rail, case when v_rail is not null then v_payer end, v_fee, v_fee_tax);
  end if;

  return v_signup;
end $$;
revoke all on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) to service_role;

-- ─── 8 · Change your answers and Can't come anymore, with an online payment (▶ 581 on mig 578's) ────────────────────
create or replace function public.club_event_signup_change(
  p_org uuid, p_signup uuid, p_version integer, p_coming integer[], p_answers jsonb
)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_s public.club_event_signups%rowtype;
  v_event public.club_events%rowtype;
  v_m public.club_event_payments%rowtype;
  v_form uuid; v_a jsonb; v_q record; v_person uuid;
  v_adults int; v_children int; v_total int;
begin
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org;
  if not found or v_s.link_version <> p_version or v_s.state <> 'coming' then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  select * into v_event from club_events e where e.id = v_s.event_id for update;
  if not v_event.signups_on or v_event.cancelled_at is not null or now() >= club_event_signups_close_at(v_event) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_s.link_version <> p_version or v_s.state <> 'coming' then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup for update;
  if found and v_m.state = 'held' and v_m.held_until <= now() then
    raise exception using errcode = 'ES006', message = 'club_event_hold_ended';
  end if;
  -- ▶ 581: money taken or being taken online fixes who is coming (the amount is on Stripe's page): answers only.
  if found and (v_m.state in ('paid', 'clearing') or v_m.rail is not null) and exists (
       select 1 from club_event_signup_people p
        where p.signup_id = p_signup and p.coming and not (p.position = any (coalesce(p_coming, '{}'::integer[])))) then
    raise exception using errcode = 'ES031', message = 'club_event_paid_people_fixed';
  end if;

  update club_event_signup_people set coming = false, updated_at = now()
   where signup_id = p_signup and coming and not (position = any (coalesce(p_coming, '{}'::integer[])));
  if not exists (select 1 from club_event_signup_people p where p.signup_id = p_signup and p.coming) then
    raise exception using errcode = 'ES005', message = 'club_event_signup_keeps_one';
  end if;
  delete from club_form_answers a using club_event_signup_people p
   where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.signup_id = p_signup and not p.coming;

  if v_m.id is not null and v_m.state = 'held' and v_m.rail is null then
    select count(*) filter (where not p.is_child), count(*) filter (where p.is_child) into v_adults, v_children
      from club_event_signup_people p where p.signup_id = p_signup and p.coming;
    v_total := v_adults * v_m.adult_cents + v_children * v_m.child_cents;
    if v_total = 0 then
      update club_event_payments set adult_count = v_adults, child_count = v_children, total_cents = 0, tax_cents = 0,
             state = 'ended', ended_at = now(), ended_by = 'nothing_owed', updated_at = now()
       where id = v_m.id;
    else
      update club_event_payments set adult_count = v_adults, child_count = v_children, total_cents = v_total,
             tax_cents = case when tax_class = 'taxable' then club_event_tax_inside(v_total, tax_rate_bp) else 0 end,
             updated_at = now()
       where id = v_m.id;
    end if;
  end if;

  v_form := club_form_for_event(p_org, v_s.event_id);
  delete from club_form_answers a using club_form_questions q
   where a.submission_id = v_s.submission_id and q.id = a.question_id and q.archived_at is null;
  for v_a in select x from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) x loop
    select q.id, q.asked into v_q from club_form_questions q
     where q.id = (v_a->>'questionId')::uuid and q.form_id = v_form and q.archived_at is null;
    if not found then raise exception using errcode = 'CF001', message = 'club_form_question_gone'; end if;
    v_person := null;
    if v_q.asked = 'per_subject' then
      select p.id into v_person from club_event_signup_people p
       where p.signup_id = p_signup and p.position = (v_a->>'person')::int and p.coming;
      if v_person is null then raise exception 'club_event_signup_change: an answer names a person not coming'; end if;
    end if;
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id,
                                   value_text, value_choice_ids, value_bool, value_date)
    select p_org, v_form, v_q.id, v_s.submission_id,
           case when v_person is null then null else 'club_event_signup_people' end, v_person,
           v.value_text, v.value_choice_ids, v.value_bool, v.value_date
      from club_form_answer_value(v_a) v;
  end loop;
  update club_event_signups set updated_at = now() where id = p_signup;
  return 'coming';
end $$;

-- Mig 578's, plus: a clearing debit stays like a paid one (ES030); a held one ends at once as before.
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
  if found and v_m.state in ('paid', 'clearing') then -- ▶ 581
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
     and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received');
  update club_event_signups
     set state = 'taken_off', contact_name = null, contact_email = null, ended_at = coalesce(ended_at, now()), updated_at = now()
   where id = p_signup;
  return 'taken_off';
end $$;

-- ─── 9 · Mark received is the club's door for money paid to it directly (▶ 581) ─────────────────────────────────────
-- A card or bank sign-up is paid by Stripe's answer only (ES038): marking it by hand would book it twice.
create or replace function public.club_event_payment_received(
  p_org uuid, p_payment uuid, p_on date, p_method text, p_reference text, p_actor uuid, p_actor_name text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype;
  v_want int; v_left int;
  v_ledger uuid; v_cat uuid; v_item uuid; v_line text; v_how text;
  v_income uuid; v_taxline uuid;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  if not found or v_m.event_id is null or v_m.signup_id is null then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  if v_m.rail is not null then raise exception using errcode = 'ES038', message = 'club_event_paid_online'; end if; -- ▶ 581
  select * into v_event from club_events e where e.id = v_m.event_id for update;
  select * into v_s from club_event_signups s where s.id = v_m.signup_id for update;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if not found or v_m.event_id is null or v_m.signup_id is null or v_event.id is null or v_s.id is null then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  if v_m.state = 'paid' then raise exception using errcode = 'ES035', message = 'club_event_already_received'; end if;
  if v_m.state = 'ended' or v_s.state not in ('coming', 'released') then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES034', message = 'club_event_cancelled'; end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date
     or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;

  if v_m.state = 'released' or v_m.held_until <= now() then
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
  update club_event_payments set state = 'paid', paid_on = p_on, paid_method = p_method, updated_at = now() where id = v_m.id;
  return jsonb_build_object('payment_id', v_m.id, 'state', 'paid');
end $$;
revoke all on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) to service_role;

-- ─── 10 · The online payment page: open, leave, clear, land, fail ───────────────────────────────────────────────────

-- The page opened: the online payment row, on the held record, its figures the record's own (never the page's).
create or replace function public.club_event_online_open(
  p_id uuid, p_org uuid, p_payment uuid, p_stripe_account text, p_description text, p_payer_email text,
  p_application_fee numeric, p_fee_pct numeric, p_fee_flat numeric, p_livemode boolean, p_session text
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype; v_app numeric(12,2) := round(p_application_fee, 2);
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org for update;
  if not found or v_m.rail is null or v_m.state <> 'held' or v_m.held_until <= now() or v_m.online_payment_id is not null
     or v_m.total_cents <= 0 then
    raise exception using errcode = 'ES039', message = 'club_event_page_cannot_open';
  end if;
  if v_app is null or v_app <= 0 or v_app > v_m.fee_cents / 100.0 then
    raise exception 'The application fee must be above zero and no more than the fee';
  end if;
  insert into online_payments(id, org_id, stripe_account_id, flow, scope, description, payer_email,
    base_amount, fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, livemode,
    stripe_checkout_session_id, rail, refund_policy, club_event_payment_id)
  values (p_id, p_org, p_stripe_account, 'event', 'full', left(p_description, 500), nullif(btrim(coalesce(p_payer_email, '')), ''),
    v_m.total_cents / 100.0, v_m.fee_cents / 100.0, v_app,
    (v_m.total_cents + case when v_m.fee_payer = 'family' then v_m.fee_cents else 0 end) / 100.0,
    v_m.fee_payer, p_fee_pct, p_fee_flat, coalesce(p_livemode, false), p_session, v_m.rail, v_m.refund_policy, v_m.id);
  update club_event_payments set online_payment_id = p_id, updated_at = now() where id = v_m.id;
  return p_id;
end $$;
revoke all on function public.club_event_online_open(uuid, uuid, uuid, text, text, text, numeric, numeric, numeric, boolean, text) from public, anon, authenticated;
grant execute on function public.club_event_online_open(uuid, uuid, uuid, text, text, text, numeric, numeric, numeric, boolean, text) to service_role;

-- An online hold that ends unpaid (the family left the page, the page could not open, or its time ran out): NO SIGN-UP IS
-- MADE (drawing tab 3; /legal 1d) — its people, answers and contact go now, and the record keeps only the counts. Called by
-- the code only after Stripe's page is closed; the release below does the same for one whose time ran out.
create or replace function public.club_event_online_unpaid(p_org uuid, p_payment uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype; v_sub uuid;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  if not found or v_m.rail is null then return false; end if;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if v_m.state <> 'held' then return false; end if;
  update club_event_payments set state = 'ended', ended_at = now(), ended_by = 'unpaid', contact_name = null, contact_email = null,
         updated_at = now() where id = v_m.id;
  if v_m.signup_id is not null then
    select s.submission_id into v_sub from club_event_signups s where s.id = v_m.signup_id;
    delete from club_event_signups where id = v_m.signup_id;
    if v_sub is not null then delete from club_form_submissions where id = v_sub; end if;
  end if;
  return true;
end $$;
revoke all on function public.club_event_online_unpaid(uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_online_unpaid(uuid, uuid) to service_role;

-- Is an online hold still the family's when Stripe's answer arrives? While its time stands, yes. After it (a slow webhook, an
-- outage), only if the family PAID while it stood (`p_at`, Stripe's time; null = unknown) and its people still fit — the spots
-- stopped counting at held_until, so another family may have taken them (/review 2026-12-01 finding 2). Locks held by the caller.
create or replace function public.club_event_online_in_time(p_m public.club_event_payments, p_event public.club_events, p_at timestamptz)
returns boolean language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_want int; v_left int;
begin
  if p_m.held_until > now() then return true; end if;
  if p_at is not null and p_at > p_m.held_until then return false; end if;
  if p_event.signup_spots is null then return true; end if;
  select count(*)::int into v_want from club_event_signup_people p where p.signup_id = p_m.signup_id and p.coming;
  v_left := p_event.signup_spots - club_event_people_coming(p_event.id);
  return v_want <= v_left;
end $$;
revoke all on function public.club_event_online_in_time(public.club_event_payments, public.club_events, timestamptz) from public, anon, authenticated;

-- A bank debit finished Stripe's page (after online_payment_clearing): its spots stay held while it clears. 'clearing' the
-- first time; 'already' after; 'late' when the hold had ended first (the debit's landing is then refunded in full).
create or replace function public.club_event_online_clearing(p_online_payment uuid)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_cancelled boolean; v_event public.club_events%rowtype;
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' then raise exception 'Not a club event payment'; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id;
  if v_m.event_id is not null then
    select * into v_event from club_events e where e.id = v_m.event_id for update;
    v_cancelled := v_event.cancelled_at is not null;
  end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  if v_m.state in ('clearing', 'paid') then return 'already'; end if;
  if v_m.state <> 'held' or coalesce(v_cancelled, true) or v_m.signup_id is null
     or not club_event_online_in_time(v_m, v_event, null) then return 'late'; end if;
  update club_event_payments set state = 'clearing', updated_at = now() where id = v_m.id;
  return 'clearing';
end $$;
revoke all on function public.club_event_online_clearing(uuid) from public, anon, authenticated;
grant execute on function public.club_event_online_clearing(uuid) to service_role;

-- Stripe says it is paid. IN TIME (the hold still stands, or the debit was clearing; the event not cancelled; the sign-up
-- there): the record is paid and the books get /accounting's lines (2026-12-01 Q2) —
--   · Event tickets: the tickets net of their tax (with no fee lines when the family's fee carries no tax: house league's net);
--   · the passed-on fee net of its tax, under Event tickets, only when the family pays it on a taxable sign-up;
--   · GST/HST collected: the tickets' tax plus the fee's, one line;
--   · Payment processing: the whole fee, when the club pays it or the family's fee was booked as income.
-- LATE: the online payment is stamped paid with its reason (never landed: no tickets, no tax, no copy), an unpaid
-- hold is ended (no sign-up is made), and a refund in full is opened for the code to make. Idempotent.
create or replace function public.club_event_online_land(
  p_online_payment uuid, p_paid_at timestamptz, p_payment_intent text, p_charge text, p_brand text, p_last4 text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype; v_day date; v_ledger uuid; v_cat uuid; v_item uuid; v_line text; v_method text;
  v_charge int; v_tickets uuid; v_feeline uuid; v_taxline uuid; v_cost uuid; v_receipt bigint; v_late text; v_refund uuid; v_sub uuid;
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
  v_late := case
    when v_event.id is null or v_s.id is null then 'gone'
    when v_event.cancelled_at is not null then 'cancelled'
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
  return jsonb_build_object('already', false, 'late', false, 'paymentId', v_m.id);
end $$;
revoke all on function public.club_event_online_land(uuid, timestamptz, text, text, text, text) from public, anon, authenticated;
grant execute on function public.club_event_online_land(uuid, timestamptz, text, text, text, text) to service_role;

-- A paid event payment that could not be recorded (a figure Stripe took that the page didn't ask for, or a landing the database
-- refused): no family is left paid with no sign-up — it is refunded in full as a late one is (/review 2026-12-01 finding 1), its
-- hold ended. Idempotent: answers the refund row.
create or replace function public.club_event_online_refund_unrecorded(p_online_payment uuid)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_r uuid; v_sub uuid;
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' or v_op.landed_at is not null or v_op.status not in ('paid', 'refunded') then return null; end if;
  select r.id into v_r from club_event_refunds r where r.online_payment_id = v_op.id and r.reason = 'late_payment';
  if v_r is not null then return v_r; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  if v_m.state in ('held', 'clearing') then
    update club_event_payments set state = 'ended', ended_at = now(), ended_by = 'unpaid', contact_name = null, contact_email = null,
           updated_at = now() where id = v_m.id;
    if v_m.signup_id is not null then
      select s.submission_id into v_sub from club_event_signups s where s.id = v_m.signup_id;
      delete from club_event_signups where id = v_m.signup_id;
      if v_sub is not null then delete from club_form_submissions where id = v_sub; end if;
    end if;
  end if;
  insert into club_event_refunds(org_id, payment_id, online_payment_id, reason, amount_cents, livemode)
  values (v_op.org_id, v_m.id, v_op.id, 'late_payment', round(v_op.total_amount * 100)::int, v_op.livemode)
  on conflict (online_payment_id) where reason = 'late_payment' do nothing
  returning id into v_r;
  if v_r is null then select r.id into v_r from club_event_refunds r where r.online_payment_id = v_op.id and r.reason = 'late_payment'; end if;
  return v_r;
end $$;
revoke all on function public.club_event_online_refund_unrecorded(uuid) from public, anon, authenticated;
grant execute on function public.club_event_online_refund_unrecorded(uuid) to service_role;

-- The bank returned a debit before it settled (after online_payment_returned): the spots go back and the sign-up has ended
-- (/legal 3); nothing was taken, nothing is booked. The family gets the event's own email (the code), never "Spots
-- released": release_emailed_at is stamped here. Its names and answers ride the clean-up's clock, as a released hold's do.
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
  update club_event_signups s set state = 'released', ended_at = now(), updated_at = now() where s.id = v_m.signup_id and s.state = 'coming';
  update club_event_payments set state = 'released', released_at = now(), release_emailed_at = now(), updated_at = now() where id = v_m.id;
  return true;
end $$;
revoke all on function public.club_event_online_returned(uuid) from public, anon, authenticated;
grant execute on function public.club_event_online_returned(uuid) to service_role;

-- The late payment's refund, as Stripe answered (the code makes it, with our application fee returned: ruling 13).
-- succeeded: Stripe's kept fee is the club's one Payment processing line, and the online payment reads refunded. pending: Stripe's
-- id is kept, the refund event settles it. failed: the reason, for the owners' by-hand notice. Idempotent.
create or replace function public.club_event_late_refund_settle(
  p_refund uuid, p_stripe_refund text, p_status text, p_reason text, p_stripe_kept_cents integer
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_cost uuid;
  v_today date := (now() at time zone 'America/Toronto')::date;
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
    if coalesce(p_stripe_kept_cents, 0) > 0 then
      v_cost := online_payment_cost_out(v_r.online_payment_id, v_today, 'Stripe''s fee on a payment that arrived late · ' || club_event_line_name(v_m),
        p_stripe_kept_cents / 100.0);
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
revoke all on function public.club_event_late_refund_settle(uuid, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.club_event_late_refund_settle(uuid, text, text, text, integer) to service_role;

-- ─── 11 · The release, with online holds (▶ 581 on mig 578's) ───────────────────────────────────────────────────────
-- A hold paid to the club directly is released as before, and returned for its one email. An ONLINE hold whose time ran out
-- (the family never finished Stripe's page; its page closed at 32 minutes) makes no sign-up: its people, answers and contact
-- go now (ruling 1: "abandoned card-page details go within a day"; /legal 1d), and it is never emailed (/legal: nothing to
-- someone who did not finish) — so it is not returned.
create or replace function public.club_event_holds_release()
returns table(payment_id uuid, org_id uuid, event_id uuid, signup_id uuid, cancelled boolean)
language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; v_m public.club_event_payments%rowtype; v_cancelled boolean; v_sub uuid;
begin
  for r in select m.id, m.event_id, m.signup_id from club_event_payments m where m.state = 'held' and m.held_until <= now() loop
    v_cancelled := null;
    if r.event_id is not null then
      select e.cancelled_at is not null into v_cancelled from club_events e where e.id = r.event_id for update skip locked;
      if not found then continue; end if;
    end if;
    if r.signup_id is not null then
      perform 1 from club_event_signups s where s.id = r.signup_id for update skip locked;
      if not found then continue; end if;
    end if;
    select * into v_m from club_event_payments m where m.id = r.id for update skip locked;
    if not found or v_m.state <> 'held' or v_m.held_until > now() then continue; end if;
    if v_m.rail is not null then
      -- Not while Stripe's page may still be paid: its own end (checkout.session.expired) or its landing answers it; a day on, the
      -- hold ends whatever Stripe said (a lost event), and a payment that lands after is refunded as late (/review finding 2).
      if v_m.held_until > now() - interval '1 day' and exists (select 1 from online_payments o where o.id = v_m.online_payment_id and o.status = 'open') then
        continue;
      end if;
      update club_event_payments m set state = 'ended', ended_at = now(), ended_by = 'unpaid', contact_name = null, contact_email = null,
             updated_at = now() where m.id = v_m.id;
      if v_m.signup_id is not null then
        select s.submission_id into v_sub from club_event_signups s where s.id = v_m.signup_id;
        delete from club_event_signups s where s.id = v_m.signup_id;
        if v_sub is not null then delete from club_form_submissions f where f.id = v_sub; end if;
      end if;
      continue;
    end if;
    update club_event_signups s set state = 'released', ended_at = v_m.held_until, updated_at = now()
     where s.id = v_m.signup_id and s.state = 'coming';
    update club_event_payments m set state = 'released', released_at = now(), updated_at = now() where m.id = v_m.id;
    payment_id := v_m.id; org_id := v_m.org_id; event_id := v_m.event_id; signup_id := v_m.signup_id;
    cancelled := coalesce(v_cancelled, true);
    return next;
  end loop;
end $$;
revoke all on function public.club_event_holds_release() from public, anon, authenticated;
grant execute on function public.club_event_holds_release() to service_role;

-- ─── 12 · The clean-up keeps a paid payer (▶ 581 on mig 578's) ──────────────────────────────────────────────────────
-- A record PAID online has no Mark received, so "never marked received" no longer means unpaid: a paid record keeps the payer
-- with the payment (ruling 1), however it was paid.
create or replace function public.club_event_signup_sweep()
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_removed int := 0; v_n int;
  r record;
begin
  for r in
    select e.id
      from club_events e
     where exists (select 1 from club_event_signups s where s.event_id = e.id)
       and (e.ends_on + 90 <= v_today
            or (e.cancelled_at is not null and (e.cancelled_at at time zone 'America/Toronto')::date + 30 <= v_today))
     for update of e skip locked
  loop
    update club_events
       set signups_removed_count = coalesce(signups_removed_count, 0) + club_event_people_coming(r.id),
           signups_removed_at = now()
     where id = r.id;
    update club_event_payments m set contact_name = null, contact_email = null, updated_at = now()
     where m.event_id = r.id and m.contact_email is not null and m.state <> 'paid' and m.reversed_at is null
       and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received');
    delete from club_event_signups where event_id = r.id;
    get diagnostics v_n = row_count;
    v_removed := v_removed + v_n;
  end loop;
  return v_removed;
end $$;
revoke all on function public.club_event_signup_sweep() from public, anon, authenticated;
grant execute on function public.club_event_signup_sweep() to service_role;

commit;

notify pgrst, 'reload schema';
