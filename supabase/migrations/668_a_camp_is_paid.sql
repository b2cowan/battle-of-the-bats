-- 668 · A camp is paid (Board Ready Stage 7 Session 4; C10, C11, C13 to C16; owner rulings 2026-12-21).
--
-- THE MONEY RECORD. A priced camp sign-up has ONE record (club_camp_records), written with the sign-up and holding the terms it
-- was made on: the tax class, rate and GST/HST number, the seller, the refund policy (/accounting S1 MUST 3). It outlives the
-- 90-day clean-up when money moved (C13), and the children's names on it go six years after the camp's year.
--   · club_camp_record_lines   — one line per child per session money has touched: the child's name, the session and its days.
--   · club_camp_payments       — one row per payment (card, bank debit, or recorded by the club), of any part of what is owed.
--   · club_camp_payment_shares — what of a payment each line holds, so a receipt can be one child's (C15).
--   · club_camp_refunds, _parts, _shares — one refund is one act; a part per payment it comes off (newest first), a share per line.
--   · club_camp_receipts       — a version per child, written in the step that moved the money.
--   · club_camp_withdraw_requests — "Ask to withdraw" once a child has paid (C11).
--
-- WHAT IS OWED is worked, never stored (club_camp_row_money): an accepted child owes the price fixed at their sign-up, less what
-- is paid and what is clearing. The deposit first, then the rest by the camp's rest-due day; past that day, all of it (C10). A
-- refund does not make a family owe again, except a refund the club made because it cancelled (put back, the child owes again).
--
-- A row holding money (paid, clearing, or a payment page open now) can't be ended or waitlisted by any door (ES096): it goes
-- through a refund. A camp's tax class locks once money is in (ES099).
--
-- MONEY HISTORY IS NEVER DELETED WITH ITS PARENT (owner ruling 2026-12-21, Session 4 review call 6): a payment, a refund and a
-- refund's parts hold their parent with NO ACTION, not cascade, so no delete of a record, a payment, a refund or an online
-- payment can take money history with it. (A whole club's deletion still goes: every one of these tables also cascades from
-- organizations, and NO ACTION is checked at the end of that one statement.) A credit note's number is unique per club (call 5;
-- a paid event's has been since 584, `unique (org_id, number)`).
--
-- Paid events are untouched, except the 90-day email clean-up (606), which now also empties the email on a camp's unpaid page
-- (owner ruling 2026-12-21, call 4). The three shared online-payment functions are re-made from their live bodies with a camp
-- arm each (▶ 668). Server-only (326's shape): RLS on, no policies, service_role reads and every write is a function here (554's shape).
-- ORDER on production: after 667. Re-runnable.

begin;
set local lock_timeout = '15s';

-- ─── 1 · A session's deposit, fixed on the child's row as the price is ──────────────────────────────────────────────

alter table public.club_camp_child_sessions add column if not exists deposit_cents integer
  check (deposit_cents is null or deposit_cents between 1 and 1000000);
comment on column public.club_camp_child_sessions.deposit_cents is
  'The session''s deposit as it stood when this row was made (C10, mig 668), never above price_cents; null = no deposit, all of it is asked. Set by the trigger club_camp_child_sessions_deposit.';

create or replace function public.club_camp_child_sessions_deposit()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.deposit_cents is null and coalesce(new.price_cents, 0) > 0 then
    -- least() skips a null, so a session with no deposit is said as null here, never as the whole price.
    select case when s.deposit_cents is null then null else nullif(least(s.deposit_cents, new.price_cents), 0) end into new.deposit_cents
      from club_event_sessions s where s.id = new.session_id;
  end if;
  return new;
end $$;
revoke all on function public.club_camp_child_sessions_deposit() from public, anon, authenticated;
drop trigger if exists club_camp_child_sessions_deposit on public.club_camp_child_sessions;
create trigger club_camp_child_sessions_deposit before insert on public.club_camp_child_sessions
  for each row execute function public.club_camp_child_sessions_deposit();

-- ─── 2 · The record and its lines ───────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_camp_records (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations(id) on delete cascade,
  event_id           uuid references public.club_events(id) on delete set null,
  -- Null once the clean-up took the sign-up; the record stays.
  signup_id          uuid unique references public.club_camp_signups(id) on delete set null,
  ref                text not null check (ref ~ '^[A-Z0-9-]{6,14}$'),
  camp_name          text not null check (char_length(camp_name) between 1 and 200),
  camp_kind          text not null check (camp_kind in ('camp', 'clinic')),
  overnight          boolean not null default false,
  camp_starts_on     date not null,
  camp_ends_on       date not null,
  contact_name       text check (contact_name is null or char_length(contact_name) between 1 and 100),
  contact_email      text check (contact_email is null or char_length(contact_email) between 3 and 254),
  seller_name        text not null check (char_length(seller_name) between 1 and 200),
  seller_address     text check (seller_address is null or char_length(seller_address) <= 400),
  tax_class          text not null check (tax_class in ('taxable', 'exempt', 'none')),
  tax_name           text check (tax_name is null or tax_name in ('GST', 'HST')),
  tax_rate_bp        integer check (tax_rate_bp is null or tax_rate_bp between 1 and 3000),
  tax_number         text check (tax_number is null or char_length(tax_number) between 1 and 40),
  refund_policy      text not null check (char_length(btrim(refund_policy)) between 1 and 300),
  refund_fixed_line  text check (refund_fixed_line is null or char_length(refund_fixed_line) <= 300),
  -- Email me my link, after the clean-up (C13): the receipts-only link's version and when the names went.
  link_version       integer not null default 0,
  names_cleared_at   timestamptz,
  signup_gone_on     date,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint club_camp_records_tax check ((tax_class = 'taxable') = (tax_rate_bp is not null) and (tax_rate_bp is null) = (tax_name is null))
);
create index if not exists club_camp_records_org_idx on public.club_camp_records (org_id);
create index if not exists club_camp_records_event_idx on public.club_camp_records (event_id) where event_id is not null;
create index if not exists club_camp_records_email_idx on public.club_camp_records (event_id, lower(contact_email)) where contact_email is not null;

create table if not exists public.club_camp_record_lines (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organizations(id) on delete cascade,
  record_id         uuid not null references public.club_camp_records(id) on delete cascade,
  -- The live row, while the sign-up stands (a move carries it on: club_camp_move_child).
  child_session_id  uuid unique references public.club_camp_child_sessions(id) on delete set null,
  -- The child's id, kept without a key: it groups one child's lines after the sign-up went.
  child_key         uuid not null,
  child_name        text check (child_name is null or char_length(child_name) between 1 and 125),
  child_position    integer not null,
  session_name      text not null check (char_length(session_name) between 1 and 200),
  session_first     date not null,
  session_last      date not null,
  -- When the club took the child off this session and settled what goes back (669): what the line still holds after is kept.
  closed_at         timestamptz,
  created_at        timestamptz not null default now()
);
alter table public.club_camp_record_lines add column if not exists closed_at timestamptz;
create index if not exists club_camp_record_lines_org_idx on public.club_camp_record_lines (org_id);
create index if not exists club_camp_record_lines_record_idx on public.club_camp_record_lines (record_id, child_position);

-- ─── 3 · Payments and what each line holds of them ──────────────────────────────────────────────────────────────────

create table if not exists public.club_camp_payments (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations(id) on delete cascade,
  record_id          uuid not null references public.club_camp_records(id),
  -- open: the pay page is up · clearing: a bank debit on its way · paid · expired: the page was left · returned: the debit
  -- bounced before it settled · undone: the club undid its own Mark received · reversed: taken back after it was paid.
  state              text not null check (state in ('open', 'clearing', 'paid', 'expired', 'returned', 'undone', 'reversed')),
  method             text not null check (method in ('card', 'bank_debit', 'etransfer', 'cash', 'cheque', 'other')),
  -- What the family pressed ('deposits', 'all'), or what the club recorded ('all', 'part').
  what               text not null check (what in ('deposits', 'all', 'part')),
  amount_cents       integer not null check (amount_cents > 0),
  tax_cents          integer not null default 0 check (tax_cents >= 0 and tax_cents <= amount_cents),
  fee_payer          text check (fee_payer is null or fee_payer in ('family', 'club')),
  fee_cents          integer not null default 0 check (fee_cents >= 0),
  fee_tax_cents      integer not null default 0 check (fee_tax_cents >= 0 and fee_tax_cents <= fee_cents),
  reference          text check (reference is null or char_length(reference) <= 120),
  paid_on            date,
  open_until         timestamptz,
  online_payment_id  uuid unique references public.online_payments(id),
  fees_entry_id      uuid references public.accounting_entries(id) on delete set null,
  fee_entry_id       uuid references public.accounting_entries(id) on delete set null,
  tax_entry_id       uuid references public.accounting_entries(id) on delete set null,
  cost_entry_id      uuid references public.accounting_entries(id) on delete set null,
  reversal_entry_ids uuid[] not null default '{}',
  won_entry_ids      uuid[] not null default '{}',
  by_user            uuid references auth.users(id) on delete set null,
  by_name            text check (by_name is null or char_length(by_name) <= 120),
  undone_at          timestamptz,
  undone_by_name     text check (undone_by_name is null or char_length(undone_by_name) <= 120),
  copy_emailed_at    timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint club_camp_payments_online check ((method in ('card', 'bank_debit')) = (fee_payer is not null)),
  constraint club_camp_payments_paid check (state <> 'paid' or paid_on is not null)
);
create index if not exists club_camp_payments_org_idx on public.club_camp_payments (org_id);
create index if not exists club_camp_payments_record_idx on public.club_camp_payments (record_id, state);
create index if not exists club_camp_payments_by_user_idx on public.club_camp_payments (by_user) where by_user is not null;
create unique index if not exists club_camp_payments_one_open on public.club_camp_payments (record_id) where state = 'open';

create table if not exists public.club_camp_payment_shares (
  payment_id    uuid not null references public.club_camp_payments(id) on delete cascade,
  line_id       uuid not null references public.club_camp_record_lines(id) on delete cascade,
  org_id        uuid not null references public.organizations(id) on delete cascade,
  amount_cents  integer not null check (amount_cents > 0),
  tax_cents     integer not null default 0 check (tax_cents >= 0),
  fee_cents     integer not null default 0 check (fee_cents >= 0),
  fee_tax_cents integer not null default 0 check (fee_tax_cents >= 0),
  primary key (payment_id, line_id)
);
alter table public.club_camp_payment_shares add column if not exists fee_tax_cents integer not null default 0 check (fee_tax_cents >= 0);
create index if not exists club_camp_payment_shares_line_idx on public.club_camp_payment_shares (line_id);
create index if not exists club_camp_payment_shares_org_idx on public.club_camp_payment_shares (org_id);

-- ─── 4 · Refunds: one act, a part per payment, a share per line (the functions are migration 669's) ─────────────────

create table if not exists public.club_camp_withdraw_requests (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  record_id       uuid not null references public.club_camp_records(id) on delete cascade,
  line_ids        uuid[] not null check (cardinality(line_ids) between 1 and 200),
  state           text not null default 'open' check (state in ('open', 'done', 'declined', 'dropped')),
  asked_at        timestamptz not null default now(),
  answered_at     timestamptz,
  answered_by     uuid references auth.users(id) on delete set null,
  answered_by_name text check (answered_by_name is null or char_length(answered_by_name) <= 120),
  answer_note     text check (answer_note is null or char_length(answer_note) <= 500),
  club_told_at    timestamptz,
  family_told_at  timestamptz,
  constraint club_camp_withdraw_requests_answered check ((state = 'open') = (answered_at is null))
);
create index if not exists club_camp_withdraw_requests_org_idx on public.club_camp_withdraw_requests (org_id, state);
create index if not exists club_camp_withdraw_requests_record_idx on public.club_camp_withdraw_requests (record_id);
create index if not exists club_camp_withdraw_requests_by_idx on public.club_camp_withdraw_requests (answered_by) where answered_by is not null;
create unique index if not exists club_camp_withdraw_requests_one_open on public.club_camp_withdraw_requests (record_id) where state = 'open';

create table if not exists public.club_camp_refunds (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  record_id        uuid not null references public.club_camp_records(id),
  request_id       uuid references public.club_camp_withdraw_requests(id) on delete set null,
  -- withdraw: a family's request · take_off: the club took the child off · part: money back, the child stays · cancel: the club
  -- cancelled the session or the camp · stripe_dashboard: made in the club's own Stripe.
  reason           text not null check (reason in ('withdraw', 'take_off', 'part', 'cancel', 'stripe_dashboard')),
  amount_cents     integer not null check (amount_cents > 0),
  fee_cents        integer not null default 0 check (fee_cents >= 0),
  -- A cancel's refund: put back, the child owes again.
  owed_again       boolean not null default false,
  by_user          uuid references auth.users(id) on delete set null,
  by_name          text check (by_name is null or char_length(by_name) <= 120),
  -- The credit note (a taxable camp only), written when the last part is settled.
  note_number      text check (note_number is null or char_length(note_number) <= 24),
  note_issued_on   date,
  note_body        jsonb check (note_body is null or jsonb_typeof(note_body) = 'object'),
  settled_at       timestamptz,
  family_told_at   timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists club_camp_refunds_org_idx on public.club_camp_refunds (org_id);
create index if not exists club_camp_refunds_record_idx on public.club_camp_refunds (record_id);
create index if not exists club_camp_refunds_request_idx on public.club_camp_refunds (request_id) where request_id is not null;
create index if not exists club_camp_refunds_by_idx on public.club_camp_refunds (by_user) where by_user is not null;
-- A credit note's number, unique per club (owner ruling 2026-12-21, call 5): the lock and the random reference already keep it so.
create unique index if not exists club_camp_refunds_note_uniq on public.club_camp_refunds (org_id, note_number) where note_number is not null;

create table if not exists public.club_camp_refund_parts (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations(id) on delete cascade,
  refund_id          uuid not null references public.club_camp_refunds(id),
  payment_id         uuid not null references public.club_camp_payments(id),
  -- Set while the part goes back the way it came (card or bank); null for one the club sends itself.
  online_payment_id  uuid references public.online_payments(id),
  amount_cents       integer not null check (amount_cents > 0),
  tax_cents          integer not null default 0 check (tax_cents >= 0),
  fee_cents          integer not null default 0 check (fee_cents >= 0),
  fee_tax_cents      integer not null default 0 check (fee_tax_cents >= 0),
  status             text not null check (status in ('pending', 'waiting', 'by_hand', 'succeeded', 'void')),
  stripe_refund_id   text,
  refunded_on        date,
  method             text check (method is null or method in ('card', 'bank_debit', 'etransfer', 'cash', 'cheque', 'other')),
  failure_reason     text check (failure_reason is null or char_length(failure_reason) <= 300),
  fees_entry_id      uuid references public.accounting_entries(id) on delete set null,
  fee_entry_id       uuid references public.accounting_entries(id) on delete set null,
  tax_entry_id       uuid references public.accounting_entries(id) on delete set null,
  cost_entry_id      uuid references public.accounting_entries(id) on delete set null,
  failure_told_at    timestamptz,
  livemode           boolean not null default false,
  created_at         timestamptz not null default now(),
  settled_at         timestamptz,
  constraint club_camp_refund_parts_settled check ((status = 'succeeded') = (refunded_on is not null))
);
create unique index if not exists club_camp_refund_parts_stripe_uniq on public.club_camp_refund_parts (stripe_refund_id) where stripe_refund_id is not null;
create index if not exists club_camp_refund_parts_org_idx on public.club_camp_refund_parts (org_id, status);
create index if not exists club_camp_refund_parts_refund_idx on public.club_camp_refund_parts (refund_id);
create index if not exists club_camp_refund_parts_payment_idx on public.club_camp_refund_parts (payment_id);
create index if not exists club_camp_refund_parts_online_idx on public.club_camp_refund_parts (online_payment_id) where online_payment_id is not null;

create table if not exists public.club_camp_refund_shares (
  part_id       uuid not null references public.club_camp_refund_parts(id) on delete cascade,
  line_id       uuid not null references public.club_camp_record_lines(id) on delete cascade,
  org_id        uuid not null references public.organizations(id) on delete cascade,
  amount_cents  integer not null check (amount_cents > 0),
  tax_cents     integer not null default 0 check (tax_cents >= 0),
  fee_cents     integer not null default 0 check (fee_cents >= 0),
  fee_tax_cents integer not null default 0 check (fee_tax_cents >= 0),
  primary key (part_id, line_id)
);
alter table public.club_camp_refund_shares add column if not exists fee_tax_cents integer not null default 0 check (fee_tax_cents >= 0);
create index if not exists club_camp_refund_shares_line_idx on public.club_camp_refund_shares (line_id);
create index if not exists club_camp_refund_shares_org_idx on public.club_camp_refund_shares (org_id);

-- Money history is never deleted with its parent (owner ruling 2026-12-21, call 6): these five keys are NO ACTION. Re-made here so
-- a database that already ran an earlier 668 (dev) holds them the same way.
alter table public.club_camp_payments drop constraint if exists club_camp_payments_record_id_fkey,
  add constraint club_camp_payments_record_id_fkey foreign key (record_id) references public.club_camp_records(id);
alter table public.club_camp_refunds drop constraint if exists club_camp_refunds_record_id_fkey,
  add constraint club_camp_refunds_record_id_fkey foreign key (record_id) references public.club_camp_records(id);
alter table public.club_camp_refund_parts drop constraint if exists club_camp_refund_parts_refund_id_fkey,
  add constraint club_camp_refund_parts_refund_id_fkey foreign key (refund_id) references public.club_camp_refunds(id);
alter table public.club_camp_refund_parts drop constraint if exists club_camp_refund_parts_payment_id_fkey,
  add constraint club_camp_refund_parts_payment_id_fkey foreign key (payment_id) references public.club_camp_payments(id);
alter table public.club_camp_refund_parts drop constraint if exists club_camp_refund_parts_online_payment_id_fkey,
  add constraint club_camp_refund_parts_online_payment_id_fkey foreign key (online_payment_id) references public.online_payments(id);

-- ─── 5 · A receipt per child, a version per movement (C15) ──────────────────────────────────────────────────────────

create table if not exists public.club_camp_receipts (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations(id) on delete cascade,
  record_id     uuid not null references public.club_camp_records(id) on delete cascade,
  child_key     uuid not null,
  version       integer not null check (version >= 1),
  issued_on     date not null,
  -- What the child's money comes to on this version (received less refunded).
  total_cents   integer not null check (total_cents >= 0),
  -- The whole receipt as issued; its child's name goes with the record's, six years after the camp's year.
  body          jsonb not null check (jsonb_typeof(body) = 'object'),
  created_at    timestamptz not null default now(),
  constraint club_camp_receipts_version_uniq unique (record_id, child_key, version)
);
create index if not exists club_camp_receipts_org_idx on public.club_camp_receipts (org_id);

-- ─── 6 · The club's books heading "Camps and clinics" (C14) ─────────────────────────────────────────────────────────

create table if not exists public.club_camp_money_words (
  org_id              uuid primary key references public.organizations(id) on delete cascade,
  category_id         uuid not null references public.budget_categories(id),
  fees_item_id        uuid not null references public.budget_items(id),
  processing_item_id  uuid not null references public.budget_items(id),
  created_at          timestamptz not null default now()
);
create index if not exists club_camp_money_words_category_idx on public.club_camp_money_words (category_id);
create index if not exists club_camp_money_words_fees_idx on public.club_camp_money_words (fees_item_id);
create index if not exists club_camp_money_words_processing_idx on public.club_camp_money_words (processing_item_id);

do $$
declare t text;
begin
  foreach t in array array['club_camp_records', 'club_camp_record_lines', 'club_camp_payments', 'club_camp_payment_shares',
    'club_camp_withdraw_requests', 'club_camp_refunds', 'club_camp_refund_parts', 'club_camp_refund_shares', 'club_camp_receipts',
    'club_camp_money_words'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select on public.%I to service_role', t);
  end loop;
end $$;
-- no-service-role-grant: club_camp_records — read-only to the server, plus its link version; every other write is a club_camp_* function (mig 668, 669)
-- no-service-role-grant: club_camp_record_lines — read-only to the server; every write is a club_camp_* function (mig 668, 669)
-- no-service-role-grant: club_camp_payments — read-only to the server, plus its email stamp; every other write is a club_camp_* function (mig 668, 669)
-- no-service-role-grant: club_camp_payment_shares — read-only to the server; every write is a club_camp_* function (mig 668)
-- no-service-role-grant: club_camp_withdraw_requests — read-only to the server, plus the two email stamps; every other write is a club_camp_* function (mig 669)
-- no-service-role-grant: club_camp_refunds — read-only to the server, plus its email stamp; every other write is a club_camp_* function (mig 669)
-- no-service-role-grant: club_camp_refund_parts — read-only to the server, plus Stripe's refund id and the failure stamp; every other write is a club_camp_* function (mig 669)
-- no-service-role-grant: club_camp_refund_shares — read-only to the server; every write is a club_camp_* function (mig 669)
-- no-service-role-grant: club_camp_receipts — read-only to the server; every version is written by the step that moved the money (mig 668, 669)
-- no-service-role-grant: club_camp_money_words — read-only to the server; written only by club_camp_money_word (mig 668)
grant update (link_version, updated_at) on public.club_camp_records to service_role;
grant update (copy_emailed_at) on public.club_camp_payments to service_role;
grant update (club_told_at, family_told_at) on public.club_camp_withdraw_requests to service_role;
grant update (family_told_at) on public.club_camp_refunds to service_role;
grant update (stripe_refund_id, failure_told_at) on public.club_camp_refund_parts to service_role;

comment on table public.club_camp_records is 'A priced camp sign-up''s money record (mig 668): written with the sign-up, holding the terms it was made on (tax, seller, refund policy). Kept past the 90-day clean-up once money moved (C13); one with no money goes with the sign-up.';
comment on table public.club_camp_record_lines is 'One child in one session on a camp''s money record (mig 668), written when money first touches it: the name and the session''s days a receipt needs. The name is cleared six years after the camp''s year (C13).';
comment on table public.club_camp_payments is 'One payment on a camp sign-up (mig 668): card or bank debit through the "camp" online flow, or recorded by the club for any amount up to what is owed (C10). amount_cents = camp fees, tax inside; the card fee is beside it.';
comment on table public.club_camp_payment_shares is 'What of a camp payment one child-and-session line holds (mig 668): each session''s deposit first, then the rest, by what is owing; the last share takes the cents.';
comment on table public.club_camp_refunds is 'One refund of a camp sign-up''s money (migs 668, 669): the act, its reason and its credit note (taxable only). Its parts are the payments it comes off.';
comment on table public.club_camp_refund_parts is 'The part of a camp refund that comes off one payment (migs 668, 669), newest payment first: back through Stripe, or sent by the club (by_hand until it is marked).';
comment on table public.club_camp_refund_shares is 'What of a refund part one child-and-session line gives back (migs 668, 669).';
comment on table public.club_camp_receipts is 'Each issued version of a child''s "Receipt for camp fees" (C15, mig 668): amounts received, never prices; the newest replaces the ones before.';
comment on table public.club_camp_withdraw_requests is 'A family''s "Ask to withdraw" once a child has paid (C11, migs 668, 669): the lines asked for and the club''s answer. One open at a time per sign-up.';
comment on table public.club_camp_money_words is 'The club''s books heading "Camps and clinics" with Camp and clinic fees and its own Payment processing (C14, mig 668): made at the club''s first priced camp.';

create or replace function public.club_camp_money_word(p_org uuid)
returns table(category_id uuid, fees_item_id uuid, processing_item_id uuid)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  select w.category_id, w.fees_item_id, w.processing_item_id into category_id, fees_item_id, processing_item_id
    from club_camp_money_words w where w.org_id = p_org;
  if category_id is not null then return next; return; end if;
  perform pg_advisory_xact_lock(hashtextextended('club_camp_money_word:' || p_org::text, 0));
  select w.category_id, w.fees_item_id, w.processing_item_id into category_id, fees_item_id, processing_item_id
    from club_camp_money_words w where w.org_id = p_org;
  if category_id is not null then return next; return; end if;

  select c.id into category_id from budget_categories c
   where c.org_id = p_org and c.scope = 'org' and c.team_id is null and lower(c.name) = 'camps and clinics'
   order by c.created_at limit 1;
  if category_id is null then
    insert into budget_categories(org_id, name, scope, is_default) values (p_org, 'Camps and clinics', 'org', false)
    returning id into category_id;
  end if;
  select i.id into fees_item_id from budget_items i
   where i.category_id = club_camp_money_word.category_id and i.direction = 'in' and lower(i.name) = 'camp and clinic fees' limit 1;
  if fees_item_id is null then
    insert into budget_items(category_id, org_id, name, direction, actual_source, is_default)
    values (category_id, p_org, 'Camp and clinic fees', 'in', 'typed', false) returning id into fees_item_id;
  end if;
  select i.id into processing_item_id from budget_items i
   where i.category_id = club_camp_money_word.category_id and i.direction = 'out' and lower(i.name) = 'payment processing' limit 1;
  if processing_item_id is null then
    insert into budget_items(category_id, org_id, name, direction, actual_source, is_default)
    values (category_id, p_org, 'Payment processing', 'out', 'typed', false) returning id into processing_item_id;
  end if;
  insert into club_camp_money_words(org_id, category_id, fees_item_id, processing_item_id)
  values (p_org, category_id, fees_item_id, processing_item_id);
  return next;
end $$;
revoke all on function public.club_camp_money_word(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_money_word(uuid) to service_role;

-- ─── 7 · Small sums ─────────────────────────────────────────────────────────────────────────────────────────────────

-- The tax inside a tax-included amount, once, half up (lib/club-event-price.ts taxInside, to the cent).
create or replace function public.club_camp_tax_inside(p_cents integer, p_bp integer)
returns integer language sql immutable set search_path = public, pg_temp as $$
  select case when coalesce(p_bp, 0) <= 0 or coalesce(p_cents, 0) <= 0 then 0
    else ((2 * p_cents::bigint * p_bp + 10000 + p_bp) / (2 * (10000 + p_bp)))::int end
$$;
revoke all on function public.club_camp_tax_inside(integer, integer) from public, anon, authenticated;

-- An amount across weights, in order, the last taking the cents. While the amount is at most the weights' sum, no part passes
-- its own weight.
create or replace function public.club_camp_split(p_amount integer, p_weights integer[])
returns integer[] language plpgsql immutable set search_path = public, pg_temp as $$
declare v_out integer[] := '{}'; v_left bigint := p_amount; v_w bigint; v_take bigint; v_sum bigint; i int;
begin
  select coalesce(sum(x), 0) into v_sum from unnest(p_weights) x;
  for i in 1 .. coalesce(cardinality(p_weights), 0) loop
    v_w := p_weights[i];
    v_take := case when v_sum = 0 then 0 else round(v_left::numeric * v_w / v_sum)::bigint end;
    v_out := v_out || v_take::int;
    v_left := v_left - v_take;
    v_sum := v_sum - v_w;
  end loop;
  return v_out;
end $$;
revoke all on function public.club_camp_split(integer, integer[]) from public, anon, authenticated;

-- ─── 8 · What each child's session holds and owes ───────────────────────────────────────────────────────────────────
-- One row per child per session of a sign-up (or of the whole camp, p_signup null). paid: landed and standing · clearing: a
-- bank debit on its way · opening: a pay page up now · back: refunded · back_owed: of it, what a cancel's refund put back on
-- the bill · going: a refund started and not settled · held: what the club has of this family's for it. owed: nothing in a cancelled
-- session or camp (what club_camp_due asks too; a session put back owes again).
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
           sum(s.amount_cents) filter (where t.status = 'succeeded' and f.owed_again) as back_owed,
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

-- What a payment made now may cover: accepted children, and offers still standing, in sessions that run. due_cents = what is
-- asked now (the deposit until the rest-due day, all of it after; C10), owed_cents = everything.
create or replace function public.club_camp_due(p_signup uuid)
returns table(row_id uuid, child_id uuid, due_cents integer, owed_cents integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select m.row_id, m.child_id,
         case when m.deposit_cents is null or e.rest_due_on is null or (now() at time zone 'America/Toronto')::date > e.rest_due_on then m.owed_cents
              else least(m.owed_cents, greatest(m.deposit_cents - m.paid_cents - m.clearing_cents + m.back_owed_cents, 0)) end,
         m.owed_cents
    from club_camp_signups su
    join club_events e on e.id = su.event_id and e.cancelled_at is null
    cross join lateral club_camp_money(su.event_id, su.id) m
    join club_camp_child_sessions c on c.id = m.row_id
    join club_event_sessions s on s.id = c.session_id and s.cancelled_at is null
    join club_camp_children k on k.id = c.child_id
   where su.id = p_signup and m.owed_cents > 0 and (c.state = 'accepted' or (c.state = 'offered' and c.offer_until > now()))
   order by k.position, s.days[1], s.start_time, s.name, c.id
$$;
revoke all on function public.club_camp_due(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_due(uuid) to service_role;

-- ─── 9 · The sign-up, on its terms ──────────────────────────────────────────────────────────────────────────────────
-- 666's club_camp_signup_place, then the money record when any session has a price. p_terms: { taxClass, taxName, taxRateBp,
-- taxNumber, sellerName, sellerAddress, refundPolicy, refundFixedLine } as the page showed them. A priced sign-up without them
-- is refused (ES001: the camp can't take a paid sign-up now).
create or replace function public.club_camp_signup_on_terms(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_guardian jsonb, p_children jsonb, p_form jsonb, p_club jsonb, p_terms jsonb
)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_out jsonb; v_signup uuid;
begin
  v_out := club_camp_signup_place(p_org, p_event, p_ref, p_contact, p_guardian, p_children, p_form, p_club);
  v_signup := (v_out->>'signup')::uuid;
  if exists (select 1 from club_camp_child_sessions c where c.signup_id = v_signup and coalesce(c.price_cents, 0) > 0) then
    if p_terms is null or nullif(btrim(p_terms->>'refundPolicy'), '') is null then
      raise exception using errcode = 'ES001', message = 'club_event_signups_closed: a priced camp needs its terms';
    end if;
    insert into club_camp_records(org_id, event_id, signup_id, ref, camp_name, camp_kind, overnight, camp_starts_on, camp_ends_on,
      contact_name, contact_email, seller_name, seller_address, tax_class, tax_name, tax_rate_bp, tax_number, refund_policy, refund_fixed_line)
    select p_org, e.id, su.id, su.ref, left(e.name, 200), e.kind, e.overnight, e.starts_on, e.ends_on, su.contact_name, su.contact_email,
           left(p_terms->>'sellerName', 200), left(nullif(btrim(p_terms->>'sellerAddress'), ''), 400), p_terms->>'taxClass',
           p_terms->>'taxName', (p_terms->>'taxRateBp')::int, nullif(btrim(p_terms->>'taxNumber'), ''), btrim(p_terms->>'refundPolicy'),
           nullif(btrim(p_terms->>'refundFixedLine'), '')
      from club_camp_signups su join club_events e on e.id = su.event_id where su.id = v_signup;
    perform club_camp_money_word(p_org);
  end if;
  return v_out;
end $$;
revoke all on function public.club_camp_signup_on_terms(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_camp_signup_on_terms(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

-- ─── 10 · Making a payment's rows (the caller holds event → sign-up → record) ───────────────────────────────────────

-- The record's lines as the sign-up reads now: a corrected name, a moved session, a renamed camp.
create or replace function public.club_camp_lines_refresh(p_record uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update club_camp_record_lines l set child_name = btrim(k.first_name) || ' ' || btrim(k.last_name), child_position = k.position,
         session_name = left(s.name, 200), session_first = s.days[1], session_last = s.days[cardinality(s.days)]
    from club_camp_child_sessions c join club_camp_children k on k.id = c.child_id join club_event_sessions s on s.id = c.session_id
   where l.record_id = p_record and l.child_session_id = c.id;
  update club_camp_records r set camp_name = left(e.name, 200), camp_kind = e.kind, overnight = e.overnight, camp_starts_on = e.starts_on,
         camp_ends_on = e.ends_on, contact_name = su.contact_name, contact_email = su.contact_email, updated_at = now()
    from club_camp_signups su join club_events e on e.id = su.event_id
   where r.id = p_record and su.id = r.signup_id;
end $$;
revoke all on function public.club_camp_lines_refresh(uuid) from public, anon, authenticated;

-- The payment row and its shares. The deposits first, then the rest, each across the lines by what is owing (C10); tax and a
-- family-paid fee split the same way, the last share taking the cents (/accounting MUST 5). Raises ES097 when more is asked
-- than is owed now.
create or replace function public.club_camp_payment_make(p_record public.club_camp_records, p_state text, p_method text, p_what text,
  p_amount integer, p_fee_payer text, p_fee integer)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_rows uuid[]; v_due int[]; v_rest int[]; v_line uuid; v_lines uuid[] := '{}'; v_a int[]; v_b int[]; v_amt int[] := '{}';
  v_taxes int[]; v_fees int[]; v_ftaxes int[]; v_tax int; v_fee_tax int := 0; v_id uuid; v_sum_due int; v_sum_owed int; i int;
begin
  select array_agg(d.row_id order by d.n), array_agg(d.due_cents order by d.n), array_agg(d.owed_cents - d.due_cents order by d.n),
         coalesce(sum(d.due_cents), 0)::int, coalesce(sum(d.owed_cents), 0)::int
    into v_rows, v_due, v_rest, v_sum_due, v_sum_owed
    from (select x.*, row_number() over () as n from club_camp_due(p_record.signup_id) x) d;
  if v_rows is null or p_amount is null or p_amount <= 0 or p_amount > v_sum_owed
     or (p_what = 'deposits' and p_amount <> v_sum_due) or (p_what = 'all' and p_amount <> v_sum_owed) then
    raise exception using errcode = 'ES097', message = 'club_camp_owed_changed', detail = coalesce(v_sum_owed, 0)::text;
  end if;
  v_a := club_camp_split(least(p_amount, v_sum_due), v_due);
  v_b := club_camp_split(greatest(p_amount - v_sum_due, 0), v_rest);
  for i in 1 .. cardinality(v_rows) loop
    if v_a[i] + v_b[i] = 0 then v_lines := v_lines || null::uuid; v_amt := v_amt || 0; continue; end if;
    insert into club_camp_record_lines(org_id, record_id, child_session_id, child_key, child_name, child_position, session_name, session_first, session_last)
    select p_record.org_id, p_record.id, c.id, k.id, btrim(k.first_name) || ' ' || btrim(k.last_name), k.position, left(s.name, 200),
           s.days[1], s.days[cardinality(s.days)]
      from club_camp_child_sessions c join club_camp_children k on k.id = c.child_id join club_event_sessions s on s.id = c.session_id
     where c.id = v_rows[i]
    on conflict (child_session_id) do update set child_name = excluded.child_name
    returning id into v_line;
    v_lines := v_lines || v_line;
    v_amt := v_amt || (v_a[i] + v_b[i]);
  end loop;
  v_tax := club_camp_tax_inside(p_amount, p_record.tax_rate_bp);
  if p_fee_payer = 'family' then v_fee_tax := club_camp_tax_inside(p_amount + p_fee, p_record.tax_rate_bp) - v_tax; end if;
  v_taxes := club_camp_split(v_tax, v_amt);
  v_fees := club_camp_split(case when p_fee_payer = 'family' then p_fee else 0 end, v_amt);
  v_ftaxes := club_camp_split(coalesce(v_fee_tax, 0), v_fees);
  insert into club_camp_payments(org_id, record_id, state, method, what, amount_cents, tax_cents, fee_payer, fee_cents, fee_tax_cents, paid_on)
  values (p_record.org_id, p_record.id, p_state, p_method, p_what, p_amount, v_tax, p_fee_payer, coalesce(p_fee, 0), v_fee_tax,
          case when p_state = 'paid' then (now() at time zone 'America/Toronto')::date end)
  returning id into v_id;
  for i in 1 .. cardinality(v_rows) loop
    if v_amt[i] > 0 then
      insert into club_camp_payment_shares(payment_id, line_id, org_id, amount_cents, tax_cents, fee_cents, fee_tax_cents)
      values (v_id, v_lines[i], p_record.org_id, v_amt[i], v_taxes[i], v_fees[i], v_ftaxes[i]);
    end if;
  end loop;
  return v_id;
end $$;
revoke all on function public.club_camp_payment_make(public.club_camp_records, text, text, text, integer, text, integer) from public, anon, authenticated;

-- An offered child a payment covers keeps their spot (C9: "To keep it, pay …").
create or replace function public.club_camp_payment_keeps(p_payment uuid)
returns void language sql security definer set search_path = public, pg_temp as $$
  update club_camp_child_sessions c set state = 'accepted', offer_until = null, decided_at = now(), updated_at = now()
    from club_camp_payment_shares s join club_camp_record_lines l on l.id = s.line_id
   where s.payment_id = p_payment and c.id = l.child_session_id and c.state = 'offered'
$$;
revoke all on function public.club_camp_payment_keeps(uuid) from public, anon, authenticated;

-- "Summer skills camp · Week 1, Week 2 · RS-1093": the camp, the sessions and the reference, never a child (C14).
create or replace function public.club_camp_line_name(p_record public.club_camp_records, p_lines uuid[], p_deposits boolean)
returns text language sql stable security definer set search_path = public, pg_temp as $$
  select left(p_record.camp_name, 160) || coalesce(' · ' || left((select string_agg(x.session_name, ', ' order by x.first, x.session_name)
      from (select l.session_name, min(l.session_first) as first from club_camp_record_lines l where l.id = any(p_lines) group by 1) x), 200), '')
    || case when p_deposits then ' deposits' else '' end || ' · ' || p_record.ref
$$;
revoke all on function public.club_camp_line_name(public.club_camp_records, uuid[], boolean) from public, anon, authenticated;

create or replace function public.club_camp_how_word(p_method text, p_reference text)
returns text language sql immutable set search_path = public, pg_temp as $$
  select case p_method when 'card' then 'online_card' when 'bank_debit' then 'online_bank' when 'etransfer' then 'E-transfer'
    when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end || coalesce(' ' || nullif(btrim(p_reference), ''), '')
$$;
revoke all on function public.club_camp_how_word(text, text) from public, anon, authenticated;

create or replace function public.club_camp_cost_out(p_org uuid, p_record uuid, p_day date, p_description text, p_amount numeric, p_method text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_cat uuid; v_item uuid; v_id uuid;
begin
  if p_amount is null or p_amount <= 0 or p_day is null then raise exception 'A money-out line needs a positive amount and day'; end if;
  select w.category_id, w.processing_item_id into v_cat, v_item from club_camp_money_word(p_org) w;
  insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
    source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method)
  values (club_general_ledger(p_org), p_day, left(p_description, 500), round(p_amount, 2), 'expense', 'posted', null,
    'club_camp', p_record, null, v_cat, v_item, p_method)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.club_camp_cost_out(uuid, uuid, date, text, numeric, text) from public, anon, authenticated;

-- A payment's lines in the club's books: the fees (less tax), a passed-on fee only when it carries tax, the tax, and the club's
-- own card fee (581's shape).
create or replace function public.club_camp_payment_book(p_payment uuid, p_day date, p_actor uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_p public.club_camp_payments%rowtype; v_r public.club_camp_records%rowtype; v_cat uuid; v_item uuid; v_ledger uuid; v_line text; v_how text;
  v_fees uuid; v_fee uuid; v_tax uuid; v_cost uuid; v_note text;
begin
  select * into v_p from club_camp_payments where id = p_payment;
  select * into v_r from club_camp_records where id = v_p.record_id;
  select w.category_id, w.fees_item_id into v_cat, v_item from club_camp_money_word(v_p.org_id) w;
  v_ledger := club_general_ledger(v_p.org_id);
  v_line := club_camp_line_name(v_r, (select array_agg(s.line_id) from club_camp_payment_shares s where s.payment_id = v_p.id), v_p.what = 'deposits');
  v_how := club_camp_how_word(v_p.method, v_p.reference);
  v_note := 'Reference ' || v_r.ref;
  if v_p.amount_cents - v_p.tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, p_day, v_line, (v_p.amount_cents - v_p.tax_cents) / 100.0, 'income', 'posted', 'camp_fees', 'club_camp', v_r.id,
      p_actor, v_cat, v_item, v_how, v_note) returning id into v_fees;
  end if;
  if v_p.fee_tax_cents > 0 and v_p.fee_cents > v_p.fee_tax_cents then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, p_day, 'Processing fee charged · ' || v_line, (v_p.fee_cents - v_p.fee_tax_cents) / 100.0, 'income', 'posted',
      'camp_fees', 'club_camp', v_r.id, p_actor, v_cat, v_item, v_how, v_note) returning id into v_fee;
  end if;
  if v_p.tax_cents + v_p.fee_tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, p_day, coalesce(v_r.tax_name, 'GST/HST') || ' on ' || v_line, (v_p.tax_cents + v_p.fee_tax_cents) / 100.0, 'income',
      'posted', 'gst_hst_collected', 'club_camp', v_r.id, p_actor, v_how, v_note) returning id into v_tax;
  end if;
  if v_p.fee_cents > 0 and (v_p.fee_payer = 'club' or v_p.fee_tax_cents > 0) then
    v_cost := club_camp_cost_out(v_p.org_id, v_r.id, p_day, 'Payment processing · ' || v_line, v_p.fee_cents / 100.0, v_how);
  end if;
  update club_camp_payments set fees_entry_id = v_fees, fee_entry_id = v_fee, tax_entry_id = v_tax, cost_entry_id = v_cost, updated_at = now()
   where id = v_p.id;
end $$;
revoke all on function public.club_camp_payment_book(uuid, date, uuid) from public, anon, authenticated;

-- ─── 11 · A child's receipt, the next version (C15) ─────────────────────────────────────────────────────────────────
-- Amounts received less refunded, never prices; each payment and refund on its day; the family-paid card fee apart. Nothing is
-- written when the child never had a payment, or nothing on it changed.
create or replace function public.club_camp_receipt_issue(p_record uuid, p_child uuid)
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype; v_body jsonb; v_last record; v_total int; v_ver int; v_tax int; v_fee int; v_ftax int;
begin
  select * into v_r from club_camp_records where id = p_record;
  with shares as (
    select s.line_id, s.amount_cents, s.tax_cents, s.fee_cents, s.fee_tax_cents, p.id as payment_id, p.paid_on, p.method, p.created_at
      from club_camp_payment_shares s join club_camp_payments p on p.id = s.payment_id and p.state = 'paid'
      join club_camp_record_lines l on l.id = s.line_id where l.record_id = p_record and l.child_key = p_child),
  backs as (
    select s.line_id, s.amount_cents, s.tax_cents, s.fee_cents, s.fee_tax_cents, t.refunded_on, t.method, t.id as part_id, t.settled_at
      from club_camp_refund_shares s join club_camp_refund_parts t on t.id = s.part_id and t.status = 'succeeded'
      join club_camp_payments p on p.id = t.payment_id and p.state = 'paid'
      join club_camp_record_lines l on l.id = s.line_id where l.record_id = p_record and l.child_key = p_child)
  select (select coalesce(sum(amount_cents), 0) from shares) - (select coalesce(sum(amount_cents), 0) from backs),
         (select coalesce(sum(tax_cents), 0) from shares) - (select coalesce(sum(tax_cents), 0) from backs),
         (select coalesce(sum(fee_cents), 0) from shares) - (select coalesce(sum(fee_cents), 0) from backs),
         (select coalesce(sum(fee_tax_cents), 0) from shares) - (select coalesce(sum(fee_tax_cents), 0) from backs),
         jsonb_build_object(
           'child', (select l.child_name from club_camp_record_lines l where l.record_id = p_record and l.child_key = p_child and l.child_name is not null limit 1),
           'sessions', (select coalesce(jsonb_agg(jsonb_build_object('name', x.session_name, 'first', x.session_first, 'last', x.session_last, 'cents', x.cents)
                          order by x.session_first, x.session_name), '[]'::jsonb)
              from (select l.session_name, l.session_first, l.session_last,
                           (select coalesce(sum(s.amount_cents), 0) from shares s where s.line_id = l.id)
                           - (select coalesce(sum(b.amount_cents), 0) from backs b where b.line_id = l.id) as cents
                      from club_camp_record_lines l where l.record_id = p_record and l.child_key = p_child
                       and exists (select 1 from shares s where s.line_id = l.id)) x),
           'payments', (select coalesce(jsonb_agg(jsonb_build_object('day', x.paid_on, 'method', x.method, 'cents', x.cents) order by x.paid_on, x.created_at), '[]'::jsonb)
              from (select payment_id, paid_on, method, created_at, sum(amount_cents) as cents from shares group by 1, 2, 3, 4) x),
           'refunds', (select coalesce(jsonb_agg(jsonb_build_object('day', x.refunded_on, 'method', x.method, 'cents', x.cents) order by x.refunded_on, x.settled_at), '[]'::jsonb)
              from (select part_id, refunded_on, method, settled_at, sum(amount_cents) as cents from backs group by 1, 2, 3, 4) x))
    into v_total, v_tax, v_fee, v_ftax, v_body;
  select version, body into v_last from club_camp_receipts where record_id = p_record and child_key = p_child order by version desc limit 1;
  if v_last.version is null and jsonb_array_length(v_body->'payments') = 0 then return null; end if;
  v_body := v_body || jsonb_build_object('payer', v_r.contact_name, 'camp', v_r.camp_name, 'kind', v_r.camp_kind, 'overnight', v_r.overnight,
    'seller', v_r.seller_name, 'address', v_r.seller_address, 'ref', v_r.ref, 'total', v_total, 'fee', greatest(v_fee, 0), 'feeTax', case when v_r.tax_class = 'taxable' then greatest(v_ftax, 0) else 0 end,
    'tax', case when v_r.tax_class = 'taxable' then jsonb_build_object('name', v_r.tax_name, 'bp', v_r.tax_rate_bp, 'number', v_r.tax_number, 'cents', v_tax) end);
  if v_last.version is not null and v_last.body = v_body then return v_last.version; end if;
  v_ver := coalesce(v_last.version, 0) + 1;
  insert into club_camp_receipts(org_id, record_id, child_key, version, issued_on, total_cents, body)
  values (v_r.org_id, p_record, p_child, v_ver, (now() at time zone 'America/Toronto')::date, greatest(v_total, 0), v_body);
  return v_ver;
end $$;
revoke all on function public.club_camp_receipt_issue(uuid, uuid) from public, anon, authenticated;

create or replace function public.club_camp_receipts_for_payment(p_payment uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_c record;
begin
  for v_c in select distinct l.record_id, l.child_key from club_camp_payment_shares s join club_camp_record_lines l on l.id = s.line_id
              where s.payment_id = p_payment order by 2 loop
    perform club_camp_receipt_issue(v_c.record_id, v_c.child_key);
  end loop;
end $$;
revoke all on function public.club_camp_receipts_for_payment(uuid) from public, anon, authenticated;

-- ─── 12 · The locks, in the one order: event → sign-up → record ─────────────────────────────────────────────────────
create or replace function public.club_camp_record_lock(p_record uuid)
returns public.club_camp_records language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype;
begin
  select * into v_r from club_camp_records where id = p_record;
  if not found then return null; end if;
  if v_r.event_id is not null then perform 1 from club_events e where e.id = v_r.event_id for update; end if;
  if v_r.signup_id is not null then perform 1 from club_camp_signups s where s.id = v_r.signup_id for update; end if;
  select * into v_r from club_camp_records where id = p_record for update;
  return v_r;
end $$;
revoke all on function public.club_camp_record_lock(uuid) from public, anon, authenticated;

-- ─── 13 · The online payment's camp flow ────────────────────────────────────────────────────────────────────────────

alter table public.online_payments add column if not exists club_camp_payment_id uuid references public.club_camp_payments(id);
comment on column public.online_payments.club_camp_payment_id is
  'A flow = camp payment (mig 668): the camp payment row it pays (a sign-up may have several over time). NULL on every other flow.';
create unique index if not exists online_payments_one_per_camp_payment on public.online_payments(club_camp_payment_id)
  where club_camp_payment_id is not null;

alter table public.online_payments drop constraint if exists online_payments_flow_chk;
alter table public.online_payments add constraint online_payments_flow_chk check (flow in ('tournament_team', 'league_signup', 'sponsorship', 'event', 'camp'));
alter table public.online_payments drop constraint if exists online_payments_flow_shape_chk;
alter table public.online_payments add constraint online_payments_flow_shape_chk check (
  (flow = 'tournament_team' and season_id is null and signup_key is null and sponsor_deal_id is null
     and sponsor_fee_tax is null and sponsor_invoice is null and club_event_payment_id is null and club_camp_payment_id is null)
  or (flow = 'league_signup' and tournament_id is null and team_id is null and signup_key is not null
     and char_length(signup_key) between 1 and 64 and scope = 'full' and sponsor_deal_id is null
     and sponsor_fee_tax is null and sponsor_invoice is null and club_event_payment_id is null and club_camp_payment_id is null)
  or (flow = 'sponsorship' and tournament_id is null and team_id is null and season_id is null and signup_key is null
     and scope = 'full' and rail = 'card' and club_event_payment_id is null and club_camp_payment_id is null
     and (sponsor_fee_tax is null or (sponsor_fee_tax >= 0 and fee_payer = 'family'))
     and (sponsor_invoice is null or jsonb_typeof(sponsor_invoice) = 'object'))
  or (flow = 'event' and tournament_id is null and team_id is null and season_id is null and signup_key is null
     and sponsor_deal_id is null and sponsor_fee_tax is null and sponsor_invoice is null and scope = 'full'
     and club_event_payment_id is not null and club_camp_payment_id is null)
  -- ▶ 668: a camp sign-up: the deposits, or all that is owed.
  or (flow = 'camp' and tournament_id is null and team_id is null and season_id is null and signup_key is null
     and sponsor_deal_id is null and sponsor_fee_tax is null and sponsor_invoice is null and scope in ('deposit', 'full')
     and club_event_payment_id is null and club_camp_payment_id is not null));

-- The pay page opened: the payment row and its online payment, on what is owed at this moment. p_amount is what the button
-- showed; owed has moved since = ES097 and no page. One page at a time per sign-up (ES098).
create or replace function public.club_camp_online_open(
  p_id uuid, p_org uuid, p_signup uuid, p_version integer, p_what text, p_rail text, p_amount integer, p_fee_payer text, p_fee integer,
  p_application_fee numeric, p_fee_pct numeric, p_fee_flat numeric, p_livemode boolean, p_stripe_account text, p_session text,
  p_description text, p_open_until timestamptz
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype; v_pay uuid; v_app numeric(12,2) := round(p_application_fee, 2);
begin
  if p_what not in ('deposits', 'all') or p_rail not in ('card', 'bank_debit') or p_fee_payer not in ('family', 'club') then
    raise exception 'club_camp_online_open: unknown choice';
  end if;
  select * into v_r from club_camp_records r where r.signup_id = p_signup and r.org_id = p_org;
  if found then v_r := club_camp_record_lock(v_r.id); end if;
  if v_r.id is null or not exists (select 1 from club_camp_signups s where s.id = p_signup and s.link_version = p_version) then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  update club_camp_payments set state = 'expired', updated_at = now() where record_id = v_r.id and state = 'open' and open_until <= now();
  if exists (select 1 from club_camp_payments p where p.record_id = v_r.id and p.state = 'open') then
    raise exception using errcode = 'ES098', message = 'club_camp_page_open';
  end if;
  if v_app is null or v_app <= 0 or v_app > p_fee / 100.0 then
    raise exception 'The application fee must be above zero and no more than the fee';
  end if;
  v_pay := club_camp_payment_make(v_r, 'open', p_rail, p_what, p_amount, p_fee_payer, p_fee);
  insert into online_payments(id, org_id, stripe_account_id, flow, scope, description, payer_email,
    base_amount, fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, livemode,
    stripe_checkout_session_id, rail, refund_policy, club_camp_payment_id)
  values (p_id, p_org, p_stripe_account, 'camp', case p_what when 'deposits' then 'deposit' else 'full' end, left(p_description, 500),
    v_r.contact_email, p_amount / 100.0, p_fee / 100.0, v_app,
    (p_amount + case when p_fee_payer = 'family' then p_fee else 0 end) / 100.0,
    p_fee_payer, p_fee_pct, p_fee_flat, coalesce(p_livemode, false), p_session, p_rail, v_r.refund_policy, v_pay);
  update club_camp_payments set online_payment_id = p_id, open_until = p_open_until, updated_at = now() where id = v_pay;
  return v_pay;
end $$;
revoke all on function public.club_camp_online_open(uuid, uuid, uuid, integer, text, text, integer, text, integer, numeric, numeric, numeric, boolean, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.club_camp_online_open(uuid, uuid, uuid, integer, text, text, integer, text, integer, numeric, numeric, numeric, boolean, text, text, text, timestamptz) to service_role;

-- The page is closed and nothing was paid (left, or its time ran out): the payment ends; the children stay as they were.
create or replace function public.club_camp_online_expired(p_online_payment uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_done boolean;
begin
  update club_camp_payments set state = 'expired', updated_at = now()
   where online_payment_id = p_online_payment and state = 'open' returning true into v_done;
  return coalesce(v_done, false);
end $$;
revoke all on function public.club_camp_online_expired(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_online_expired(uuid) to service_role;

-- A bank debit left Stripe's page (after online_payment_clearing): "Accepted · payment clearing". An offer it covers is kept.
create or replace function public.club_camp_online_clearing(p_online_payment uuid)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_p public.club_camp_payments%rowtype;
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'camp' then raise exception 'Not a camp payment'; end if;
  select * into v_p from club_camp_payments where id = v_op.club_camp_payment_id;
  perform club_camp_record_lock(v_p.record_id);
  select * into v_p from club_camp_payments where id = v_p.id for update;
  if v_p.state not in ('open', 'expired') then return 'already'; end if;
  update club_camp_payments set state = 'clearing', open_until = null, updated_at = now() where id = v_p.id;
  perform club_camp_payment_keeps(v_p.id);
  return 'clearing';
end $$;
revoke all on function public.club_camp_online_clearing(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_online_clearing(uuid) to service_role;

-- The money arrived: booked, the offers it covers kept, a receipt version for each child. Money that arrives always lands (a
-- child who left meanwhile reads as money to give back on the club's list, never a payment lost).
create or replace function public.club_camp_online_land(
  p_online_payment uuid, p_paid_at timestamptz, p_payment_intent text, p_charge text, p_brand text, p_last4 text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_p public.club_camp_payments%rowtype; v_day date; v_cost uuid;
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'camp' then raise exception 'Not a camp payment'; end if;
  if v_op.landed_at is not null then return jsonb_build_object('already', true, 'paymentId', v_op.club_camp_payment_id); end if;
  select * into v_p from club_camp_payments where id = v_op.club_camp_payment_id;
  perform club_camp_record_lock(v_p.record_id);
  select * into v_p from club_camp_payments where id = v_p.id for update;
  select * into v_op from online_payments where id = p_online_payment for update;
  if v_op.landed_at is not null then return jsonb_build_object('already', true, 'paymentId', v_p.id); end if;
  perform club_camp_lines_refresh(v_p.record_id);
  v_day := club_sponsor_book_day(v_op.org_id, (p_paid_at at time zone 'America/Toronto')::date);
  update club_camp_payments set state = 'paid', paid_on = (p_paid_at at time zone 'America/Toronto')::date, open_until = null, updated_at = now()
   where id = v_p.id;
  perform club_camp_payment_keeps(v_p.id);
  perform club_camp_payment_book(v_p.id, v_day, null);
  select cost_entry_id into v_cost from club_camp_payments where id = v_p.id;
  perform set_config('flhq.online_payment_write', 'on', true);
  update online_payments set status = 'paid', paid_at = p_paid_at, paid_on = v_day, landed_at = now(), land_error = null,
    stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id),
    stripe_charge_id = coalesce(p_charge, stripe_charge_id), card_brand = coalesce(p_brand, card_brand),
    card_last4 = coalesce(p_last4, card_last4), receipt_no = coalesce(receipt_no, nextval('online_payment_receipt_seq')),
    processing_cost_entry_id = v_cost, updated_at = now()
  where id = v_op.id;
  perform set_config('flhq.online_payment_write', 'off', true);
  -- A refund that waited for this debit goes out now.
  update club_camp_refund_parts set status = 'pending' where payment_id = v_p.id and status = 'waiting';
  perform club_camp_receipts_for_payment(v_p.id);
  return jsonb_build_object('already', false, 'paymentId', v_p.id, 'recordId', v_p.record_id);
end $$;
revoke all on function public.club_camp_online_land(uuid, timestamptz, text, text, text, text) from public, anon, authenticated;
grant execute on function public.club_camp_online_land(uuid, timestamptz, text, text, text, text) to service_role;

-- The debit bounced before it settled: nothing was received, the children stay accepted and owe again.
create or replace function public.club_camp_online_returned(p_online_payment uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_p public.club_camp_payments%rowtype;
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'camp' then raise exception 'Not a camp payment'; end if;
  select * into v_p from club_camp_payments where id = v_op.club_camp_payment_id;
  perform club_camp_record_lock(v_p.record_id);
  select * into v_p from club_camp_payments where id = v_p.id for update;
  if v_p.state not in ('open', 'clearing', 'expired') then return false; end if;
  update club_camp_refund_parts set status = 'void', settled_at = now() where payment_id = v_p.id and status in ('waiting', 'pending', 'by_hand');
  update club_camp_payments set state = 'returned', open_until = null, updated_at = now() where id = v_p.id;
  return true;
end $$;
revoke all on function public.club_camp_online_returned(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_online_returned(uuid) to service_role;

-- ─── 14 · Mark received, and its Undo (C10: the rest, all of it, or a typed amount) ─────────────────────────────────
-- Refuses ES003 (gone), ES034 (the camp is cancelled), ES037 (a bad day or way), ES097 (more than is owed; detail = what is
-- owed), ES098 (a family is on the pay page now).
create or replace function public.club_camp_payment_received(
  p_org uuid, p_signup uuid, p_amount integer, p_on date, p_method text, p_reference text, p_actor uuid, p_actor_name text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype; v_pay uuid; v_owed int; v_day date; v_ids uuid[];
begin
  select * into v_r from club_camp_records r where r.signup_id = p_signup and r.org_id = p_org;
  if found then v_r := club_camp_record_lock(v_r.id); end if;
  if v_r.id is null or v_r.signup_id is null then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  if exists (select 1 from club_events e where e.id = v_r.event_id and e.cancelled_at is not null) then
    raise exception using errcode = 'ES034', message = 'club_event_cancelled';
  end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date or p_method not in ('etransfer', 'cash', 'cheque', 'other')
     or p_actor_name is null or btrim(p_actor_name) = '' then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  update club_camp_payments set state = 'expired', updated_at = now() where record_id = v_r.id and state = 'open' and open_until <= now();
  if exists (select 1 from club_camp_payments p where p.record_id = v_r.id and p.state = 'open') then
    raise exception using errcode = 'ES098', message = 'club_camp_page_open';
  end if;
  select coalesce(sum(d.owed_cents), 0)::int into v_owed from club_camp_due(p_signup) d;
  v_pay := club_camp_payment_make(v_r, 'paid', p_method, case when p_amount = v_owed then 'all' else 'part' end, p_amount, null, 0);
  update club_camp_payments set paid_on = p_on, reference = nullif(left(btrim(coalesce(p_reference, '')), 120), ''), by_user = p_actor,
         by_name = left(btrim(p_actor_name), 120) where id = v_pay;
  perform club_camp_lines_refresh(v_r.id);
  perform club_camp_payment_keeps(v_pay);
  v_day := club_sponsor_book_day(p_org, p_on);
  perform club_camp_payment_book(v_pay, v_day, p_actor);
  select array_remove(array[p.fees_entry_id, p.tax_entry_id], null) into v_ids from club_camp_payments p where p.id = v_pay;
  perform club_book_lines_sent_on(v_ids, p_on);
  perform club_camp_receipts_for_payment(v_pay);
  return jsonb_build_object('paymentId', v_pay, 'recordId', v_r.id, 'left', v_owed - p_amount);
end $$;
revoke all on function public.club_camp_payment_received(uuid, uuid, integer, date, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_payment_received(uuid, uuid, integer, date, text, text, uuid, text) to service_role;

-- Refuses ES038 (paid online), ES040 (a refund has begun on it), ES035 (already undone).
create or replace function public.club_camp_payment_undo(p_org uuid, p_payment uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_p public.club_camp_payments%rowtype;
begin
  select * into v_p from club_camp_payments where id = p_payment and org_id = p_org;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  perform club_camp_record_lock(v_p.record_id);
  select * into v_p from club_camp_payments where id = p_payment for update;
  if v_p.method in ('card', 'bank_debit') then raise exception using errcode = 'ES038', message = 'club_event_paid_online'; end if;
  if v_p.state <> 'paid' then raise exception using errcode = 'ES035', message = 'club_event_already_received'; end if;
  if exists (select 1 from club_camp_refund_parts t where t.payment_id = p_payment and t.status <> 'void') then
    raise exception using errcode = 'ES040', message = 'club_event_refund_begun';
  end if;
  update accounting_entries set status = 'void', void_reason = 'Marked received by mistake', voided_by = p_actor,
         voided_at = now(), updated_at = now()
   where id in (v_p.fees_entry_id, v_p.tax_entry_id) and status <> 'void';
  update club_camp_payments set state = 'undone', undone_at = now(), undone_by_name = left(btrim(coalesce(p_actor_name, '')), 120), updated_at = now()
   where id = p_payment;
  perform club_camp_receipts_for_payment(p_payment);
  return jsonb_build_object('paymentId', p_payment, 'recordId', v_p.record_id);
end $$;
revoke all on function public.club_camp_payment_undo(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_payment_undo(uuid, uuid, uuid, text) to service_role;

-- ─── 15 · Taken back after it was paid: a lost card dispute, a debit reversed late; and a dispute won after ─────────

-- What the club's books still hold of a payment comes out by visible lines (never a void); a refund of it not yet sent never
-- goes. The children owe again. Called by online_payment_reverse, which holds the record's lock.
create or replace function public.club_camp_payment_reversed(p_payment uuid, p_card boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_p public.club_camp_payments%rowtype; v_r public.club_camp_records%rowtype; v_in numeric(12,2); v_tax numeric(12,2); v_cat uuid; v_item uuid;
  v_ledger uuid; v_line text; v_method text; v_today date := (now() at time zone 'America/Toronto')::date; v_a uuid; v_b uuid; v_void int;
begin
  select * into v_p from club_camp_payments where id = p_payment for update;
  update club_camp_refund_parts set status = 'void', settled_at = now()
   where payment_id = p_payment and (status in ('by_hand', 'waiting') or (status = 'pending' and stripe_refund_id is null));
  get diagnostics v_void = row_count;
  if v_p.state <> 'paid' then return jsonb_build_object('taken', 0, 'voided', v_void); end if;
  select * into v_r from club_camp_records where id = v_p.record_id;
  select coalesce(sum(e.amount), 0) into v_in from accounting_entries e where e.id in (v_p.fees_entry_id, v_p.fee_entry_id) and e.status = 'posted';
  select coalesce(sum(e.amount), 0) into v_tax from accounting_entries e where e.id = v_p.tax_entry_id and e.status = 'posted';
  select v_in - coalesce(sum(e.amount), 0) into v_in from club_camp_refund_parts t join accounting_entries e on e.id in (t.fees_entry_id, t.fee_entry_id)
   where t.payment_id = p_payment and e.status = 'posted';
  select v_tax - coalesce(sum(e.amount), 0) into v_tax from club_camp_refund_parts t join accounting_entries e on e.id = t.tax_entry_id
   where t.payment_id = p_payment and e.status = 'posted';
  v_in := greatest(v_in, 0); v_tax := greatest(v_tax, 0);
  v_ledger := club_general_ledger(v_p.org_id);
  select w.category_id, w.fees_item_id into v_cat, v_item from club_camp_money_word(v_p.org_id) w;
  v_line := club_camp_line_name(v_r, (select array_agg(s.line_id) from club_camp_payment_shares s where s.payment_id = p_payment), v_p.what = 'deposits');
  v_method := club_camp_how_word(v_p.method, null);
  if v_in > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, v_today, (case when p_card then 'Dispute lost · ' else 'Returned by the bank · ' end) || v_line, v_in, 'expense', 'posted',
      'camp_fees', 'club_camp', v_r.id, null, v_cat, v_item, v_method, 'Reference ' || v_r.ref) returning id into v_a;
  end if;
  if v_tax > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, v_today, coalesce(v_r.tax_name, 'GST/HST') || ' back · ' || v_line, v_tax, 'expense', 'posted', 'gst_hst_collected',
      'club_camp', v_r.id, null, v_method, 'Reference ' || v_r.ref) returning id into v_b;
  end if;
  update club_camp_payments set state = 'reversed', reversal_entry_ids = array_remove(array[v_a, v_b], null), updated_at = now() where id = p_payment;
  perform club_camp_receipts_for_payment(p_payment);
  return jsonb_build_object('taken', v_in + v_tax, 'entryId', v_a, 'voided', v_void);
end $$;
revoke all on function public.club_camp_payment_reversed(uuid, boolean) from public, anon, authenticated;

-- Won after it was lost: the same lines come back, and the payment stands again.
create or replace function public.club_camp_payment_restored(p_payment uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_p public.club_camp_payments%rowtype; v_e record; v_id uuid; v_ids uuid[] := '{}'; v_sum numeric(12,2) := 0;
begin
  select * into v_p from club_camp_payments where id = p_payment for update;
  if v_p.state <> 'reversed' then return '[]'::jsonb; end if;
  for v_e in select * from accounting_entries e where e.id = any(v_p.reversal_entry_ids) and e.status = 'posted' order by e.created_at, e.id loop
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_e.ledger_id, (now() at time zone 'America/Toronto')::date, 'Dispute won · ' || regexp_replace(v_e.description, '^Dispute lost · ', ''),
      v_e.amount, 'income', 'posted', v_e.category, 'club_camp', v_p.record_id, null, v_e.budget_category_id, v_e.budget_item_id, v_e.payment_method, v_e.notes)
    returning id into v_id;
    v_ids := v_ids || v_id; v_sum := v_sum + v_e.amount;
  end loop;
  update club_camp_payments set state = 'paid', won_entry_ids = v_ids, updated_at = now() where id = p_payment;
  perform club_camp_receipts_for_payment(p_payment);
  return jsonb_build_array(jsonb_build_object('campPaymentId', p_payment, 'amount', v_sum, 'entryId', v_ids[1]));
end $$;
revoke all on function public.club_camp_payment_restored(uuid) from public, anon, authenticated;

-- An online camp payment's status as its refunds say: what went back against what the family was charged.
create or replace function public.club_camp_online_status(p_payment uuid)
returns text language sql stable security definer set search_path = public, pg_temp as $$
  select case when b.back = 0 then 'paid'
              when b.back >= p.amount_cents + case when p.fee_payer = 'family' then p.fee_cents else 0 end then 'refunded' else 'partly_refunded' end
    from club_camp_payments p
    cross join lateral (select coalesce(sum(t.amount_cents + t.fee_cents), 0)::int as back from club_camp_refund_parts t
                         where t.payment_id = p.id and t.status = 'succeeded') b
   where p.id = p_payment
$$;
revoke all on function public.club_camp_online_status(uuid) from public, anon, authenticated;

-- ─── 16 · Guards ────────────────────────────────────────────────────────────────────────────────────────────────────

-- A child whose session holds money (paid, clearing, or on the pay page now) is never ended or put back in line by a press:
-- it goes through a refund, which marks the money going first (ES096).
create or replace function public.club_camp_child_sessions_money_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m record;
begin
  if old.state not in ('review', 'accepted', 'offered') or new.state in ('review', 'accepted', 'offered') then return new; end if;
  if coalesce(current_setting('flhq.camp_child_off', true), 'off') = 'on' then return new; end if; -- 669's refund: the club settled what goes back
  if not exists (select 1 from club_camp_record_lines l where l.child_session_id = old.id) then return new; end if;
  select m.held_cents, m.opening_cents into v_m from club_camp_money(old.event_id, old.signup_id) m where m.row_id = old.id;
  if v_m.held_cents > 0 or v_m.opening_cents > 0 then
    raise exception using errcode = 'ES096', message = 'club_camp_child_has_paid', detail = case when v_m.opening_cents > 0 then 'open' else 'paid' end;
  end if;
  return new;
end $$;
revoke all on function public.club_camp_child_sessions_money_guard() from public, anon, authenticated;
drop trigger if exists club_camp_child_sessions_money_guard on public.club_camp_child_sessions;
create trigger club_camp_child_sessions_money_guard before update of state on public.club_camp_child_sessions
  for each row execute function public.club_camp_child_sessions_money_guard();

-- The camp itself: never deleted once money moved (ES021, as a paid event); its tax class never changed once money is in or on
-- its way (ES099, C14); it stays a camp while its money record stands.
create or replace function public.club_events_camp_money_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' then
    if not exists (select 1 from organizations o where o.id = old.org_id) then return old; end if;
    if exists (select 1 from club_camp_records r join club_camp_payments p on p.record_id = r.id
                where r.event_id = old.id and p.state in ('open', 'clearing', 'paid', 'reversed')) then
      raise exception using errcode = 'ES021', message = 'club_event_money_has_moved';
    end if;
    return old;
  end if;
  if new.tax_class is distinct from old.tax_class and old.kind in ('camp', 'clinic')
     and exists (select 1 from club_camp_records r join club_camp_payments p on p.record_id = r.id
                  where r.event_id = old.id and p.state in ('open', 'clearing', 'paid', 'reversed')) then
    raise exception using errcode = 'ES099', message = 'club_camp_tax_locked';
  end if;
  if old.kind in ('camp', 'clinic') and new.kind not in ('camp', 'clinic') and exists (select 1 from club_camp_records r where r.event_id = old.id) then
    raise exception using errcode = 'ES081', message = 'kind_has_signups: a camp with money records stays a camp';
  end if;
  return new;
end $$;
revoke all on function public.club_events_camp_money_guard() from public, anon, authenticated;
drop trigger if exists club_events_camp_money_guard on public.club_events;
create trigger club_events_camp_money_guard before delete or update of tax_class, kind on public.club_events
  for each row execute function public.club_events_camp_money_guard();

-- A sign-up going (the clean-up, the camp's delete) leaves its record behind only when money moved: the names a receipt needs,
-- on the children who paid. Otherwise nothing personal stays (C13).
create or replace function public.club_camp_signup_leaves_record()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype;
begin
  select * into v_r from club_camp_records where signup_id = old.id for update;
  if not found then return old; end if;
  perform club_camp_lines_refresh(v_r.id);
  update club_camp_record_lines l set child_name = null where l.record_id = v_r.id
     and not exists (select 1 from club_camp_record_lines x join club_camp_payment_shares s on s.line_id = x.id
                       join club_camp_payments p on p.id = s.payment_id and p.state in ('clearing', 'paid', 'reversed')
                      where x.record_id = v_r.id and x.child_key = l.child_key);
  if exists (select 1 from club_camp_payments p where p.record_id = v_r.id and p.state in ('clearing', 'paid', 'reversed')) then
    update club_camp_records set signup_gone_on = (now() at time zone 'America/Toronto')::date, updated_at = now() where id = v_r.id;
  elsif exists (select 1 from club_camp_payments p where p.record_id = v_r.id) then
    update club_camp_records set contact_name = null, contact_email = null, updated_at = now(),
           signup_gone_on = (now() at time zone 'America/Toronto')::date where id = v_r.id;
    update online_payments o set payer_email = null, updated_at = now()
     where o.payer_email is not null and o.paid_at is null and o.status in ('open', 'expired')
       and o.id in (select p.online_payment_id from club_camp_payments p where p.record_id = v_r.id and p.online_payment_id is not null);
    delete from club_camp_receipts where record_id = v_r.id;
  else
    delete from club_camp_records where id = v_r.id;
  end if;
  return old;
end $$;
revoke all on function public.club_camp_signup_leaves_record() from public, anon, authenticated;
drop trigger if exists club_camp_signup_leaves_record on public.club_camp_signups;
create trigger club_camp_signup_leaves_record before delete on public.club_camp_signups
  for each row execute function public.club_camp_signup_leaves_record();

-- Six years after the camp's year (C13): from January 1 of the seventh year the children's names go from the lines, the receipts
-- and the credit notes; the money stays. Returns how many records it cleared.
create or replace function public.club_camp_names_clear()
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ids uuid[];
begin
  with due as (
    update club_camp_records set names_cleared_at = now(), updated_at = now()
     where names_cleared_at is null and signup_id is null
       and extract(year from (now() at time zone 'America/Toronto')) > extract(year from camp_ends_on) + 6
    returning id)
  select coalesce(array_agg(id), '{}'::uuid[]) into v_ids from due;
  if cardinality(v_ids) = 0 then return 0; end if;
  update club_camp_record_lines set child_name = null where record_id = any(v_ids) and child_name is not null;
  update club_camp_receipts set body = body - 'child' where record_id = any(v_ids);
  update club_camp_refunds set note_body = note_body - 'children' where record_id = any(v_ids) and note_body is not null;
  return cardinality(v_ids);
end $$;
revoke all on function public.club_camp_names_clear() from public, anon, authenticated;
grant execute on function public.club_camp_names_clear() to service_role;

-- ─── 17 · Moving a child with money, the lapse, and the clean-up (666's, changes marked ▶ 668) ──────────────────────

CREATE OR REPLACE FUNCTION public.club_camp_move_child(p_org uuid, p_row uuid, p_session uuid, p_user uuid)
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
  select m.line_id, m.held_cents, m.opening_cents into v_line, v_held, v_opening from club_camp_money(v_r.event_id, v_r.signup_id) m where m.row_id = p_row;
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
  if v_line is not null then -- ▶ 668: the money line follows the child, and their receipt names the new session
    update club_camp_record_lines set child_session_id = v_new where id = v_line returning record_id into v_rec;
    perform club_camp_lines_refresh(v_rec);
    perform club_camp_receipt_issue(v_rec, v_r.child_id);
  end if;
  if v_r.state in ('review', 'accepted', 'offered') then v_offered := club_camp_spot_freed(v_r.session_id, false); end if;
  return jsonb_build_object('state', v_state, 'position', v_wpos, 'offered', to_jsonb(v_offered));
end $function$;
revoke all on function public.club_camp_move_child(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_move_child(uuid, uuid, uuid, uuid) to service_role;

CREATE OR REPLACE FUNCTION public.club_camp_offers_lapse()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  r record; v_lapsed uuid[] := '{}'; v_offered uuid[] := '{}'; v_more uuid[];
begin
  for r in
    select distinct c.event_id from club_camp_child_sessions c where c.state = 'offered' and c.offer_until <= now()
  loop
    perform 1 from club_events where id = r.event_id for update skip locked;
    if not found then continue; end if;
    declare v_row record;
    begin
      for v_row in select c.id, c.session_id from club_camp_child_sessions c
                     join club_event_sessions s on s.id = c.session_id
                     join club_events e on e.id = c.event_id
                    where c.event_id = r.event_id and c.state = 'offered' and c.offer_until <= now()
                      -- ▶ 668: never while the family is on the pay page for it, or its payment is on its way
                      and not exists (select 1 from club_camp_record_lines l join club_camp_payment_shares x on x.line_id = l.id
                                        join club_camp_payments p on p.id = x.payment_id
                                       where l.child_session_id = c.id and (p.state = 'clearing' or (p.state = 'open' and p.open_until > now())))
                      and s.cancelled_at is null and e.cancelled_at is null
                    for update of c loop
        update club_camp_child_sessions
           set state = 'lapsed', ended_at = now(), ended_by = 'lapse', lapse_emailed_at = null, updated_at = now()
         where id = v_row.id;
        v_lapsed := v_lapsed || v_row.id;
        v_more := club_camp_spot_freed(v_row.session_id, true);
        v_offered := v_offered || v_more;
      end loop;
    end;
  end loop;
  return jsonb_build_object('lapsed', to_jsonb(v_lapsed), 'offered', to_jsonb(v_offered));
end $function$;
revoke all on function public.club_camp_offers_lapse() from public, anon, authenticated;
grant execute on function public.club_camp_offers_lapse() to service_role;

CREATE OR REPLACE FUNCTION public.club_camp_sweep()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_removed int := 0; v_n int;
  r record;
begin
  for r in
    select e.id, e.ends_on, e.cancelled_at
      from club_events e
     where e.kind in ('camp', 'clinic')
       and exists (select 1 from club_camp_signups s where s.event_id = e.id)
     for update of e skip locked
  loop
    if r.ends_on + 90 <= v_today
       or (r.cancelled_at is not null and (r.cancelled_at at time zone 'America/Toronto')::date + 30 <= v_today) then
      -- The whole sign-up: 90 days after the camp's last day, 30 after a cancel not put back.
      delete from club_camp_signups where event_id = r.id;
      get diagnostics v_n = row_count;
      v_removed := v_removed + v_n;
      continue;
    end if;
    -- A club's decline, 30 days after it.
    delete from club_camp_child_sessions
     where event_id = r.id and state = 'declined' and (ended_at at time zone 'America/Toronto')::date + 30 <= v_today;
    -- A child never placed (still waiting, or an offer not kept), 30 days after the camp's last day.
    if r.ends_on + 30 <= v_today then
      delete from club_camp_child_sessions where event_id = r.id and state in ('waitlist', 'lapsed');
    end if;
    -- A child left in no session goes (their answers and files with them), then a sign-up left with no child.
    delete from club_camp_children c
     where c.event_id = r.id and not exists (select 1 from club_camp_child_sessions x where x.child_id = c.id);
    delete from club_camp_signups s
     where s.event_id = r.id and not exists (select 1 from club_camp_children c where c.signup_id = s.id);
    get diagnostics v_n = row_count;
    v_removed := v_removed + v_n;
  end loop;
  perform club_camp_names_clear(); -- ▶ 668 (C13): the names on money records, six years after the camp's year
  return v_removed;
end $function$;
revoke all on function public.club_camp_sweep() from public, anon, authenticated;
grant execute on function public.club_camp_sweep() to service_role;

-- An unpaid camp page's email goes 90 days after the page was opened, as an event's does (owner ruling 2026-12-21, call 4): 606's
-- clean-up, its live body with the camp flow added (▶ 668). It runs in the six-hourly job as its own step whether camps are
-- switched on or not, so an address never waits on the switch. "Nobody paid" is unchanged: open or expired, never paid, no intent.
CREATE OR REPLACE FUNCTION public.club_event_unpaid_email_sweep()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE v_n integer;
BEGIN
  UPDATE online_payments o
     SET payer_email = NULL, updated_at = now()
   WHERE o.payer_email IS NOT NULL
     AND o.id IN (
       SELECT p.id FROM online_payments p
        WHERE p.flow IN ('event', 'camp') -- ▶ 668: a camp's unpaid page too
          AND p.payer_email IS NOT NULL
          AND p.status IN ('open', 'expired')
          AND p.paid_at IS NULL
          AND p.stripe_payment_intent_id IS NULL
          AND p.created_at <= now() - interval '90 days'
        ORDER BY p.created_at
        LIMIT 1000);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END $$;
REVOKE ALL ON FUNCTION public.club_event_unpaid_email_sweep() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_event_unpaid_email_sweep() TO service_role;

-- ─── 18 · The shared online-payment functions, each its live body with a camp arm (▶ 668) ───────────────────────────

CREATE OR REPLACE FUNCTION public.online_payments_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
       OR (NEW.flow = 'camp' AND NEW.club_camp_payment_id IS NULL)                 -- ▶ 668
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
     OR NEW.club_camp_payment_id IS DISTINCT FROM OLD.club_camp_payment_id                          -- ▶ 668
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
END $function$;
revoke all on function public.online_payments_guard() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.online_payment_cost_out(p_op uuid, p_day date, p_description text, p_amount numeric)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  IF v_op.flow = 'camp' THEN                                                            -- ▶ 668
    RETURN club_camp_cost_out(v_op.org_id, (SELECT p.record_id FROM club_camp_payments p WHERE p.id = v_op.club_camp_payment_id), v_day, p_description, p_amount, v_method);
  END IF;
  IF v_op.tournament_id IS NULL THEN RETURN NULL; END IF;
  -- ▶ 646 (L5): never a Stripe cost in a book that holds none of this payment's money, even after the club adds Accounting.
  IF NOT online_payment_in_tournament_book(v_op.id) THEN RETURN NULL; END IF;
  RETURN online_payment_post_out(v_op.tournament_id, 'Payment processing', v_day, p_description, p_amount, v_op.id, NULL, v_method);
END $function$;
revoke all on function public.online_payment_cost_out(uuid, date, text, numeric) from public, anon, authenticated;
grant execute on function public.online_payment_cost_out(uuid, date, text, numeric) to service_role;

CREATE OR REPLACE FUNCTION public.online_payment_lock_for_cost(p_op uuid)
 RETURNS online_payments
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_op public.online_payments%ROWTYPE;
BEGIN
  SELECT * INTO v_op FROM online_payments WHERE id = p_op;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  IF v_op.tournament_id IS NOT NULL THEN PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR NO KEY UPDATE; END IF;
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  IF v_op.season_id IS NOT NULL THEN PERFORM 1 FROM league_seasons s WHERE s.id = v_op.season_id FOR NO KEY UPDATE; END IF;
  IF v_op.sponsor_deal_id IS NOT NULL THEN PERFORM 1 FROM club_sponsor_deals d WHERE d.id = v_op.sponsor_deal_id FOR UPDATE; END IF; -- ▶ 530
  IF v_op.club_event_payment_id IS NOT NULL THEN PERFORM 1 FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE; END IF; -- ▶ 581
  IF v_op.club_camp_payment_id IS NOT NULL THEN -- ▶ 668: a camp's event, sign-up and record, the order every camp money writer takes
    PERFORM club_camp_record_lock(p.record_id) FROM club_camp_payments p WHERE p.id = v_op.club_camp_payment_id;
  END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_op FOR UPDATE;
  RETURN v_op;
END $function$;
revoke all on function public.online_payment_lock_for_cost(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.online_payment_reverse(p_online_payment uuid, p_dispute text, p_reason text, p_detail text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_op public.online_payments%ROWTYPE; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_it public.online_payment_items%ROWTYPE; v_row public.tournament_team_payments%ROWTYPE;
  v_entry uuid; v_refusal text; v_children jsonb := '[]'::jsonb; v_refresh jsonb; v_left numeric(12,2);
  v_card boolean; v_method text; v_taken numeric(12,2) := 0;
  v_fee_left numeric(12,2); v_fee_entry uuid; -- ▶ 501
  v_m public.club_event_payments%ROWTYPE; v_in numeric(12,2); v_tax numeric(12,2); v_taxline uuid; v_cat uuid; v_item uuid; v_ledger uuid; -- ▶ 581
  v_void public.club_event_refunds%ROWTYPE; v_voided int := 0; -- ▶ 634
  v_camp jsonb; -- ▶ 668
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
  -- ▶ 634 (/accounting Session B SHOULD 3): a club event's sign-up before its record, as Cancel and a refund's answer take them
  -- (event → sign-up → record). A lost dispute now voids a waiting refund and ends its sign-up, and Cancel now runs during a dispute.
  IF v_op.club_event_payment_id IS NOT NULL THEN
    PERFORM 1 FROM club_event_signups s
     WHERE s.id = (SELECT m.signup_id FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id) FOR UPDATE;
  END IF;
  IF v_op.club_event_payment_id IS NOT NULL THEN -- ▶ 581
    SELECT * INTO v_m FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE;
  END IF;
  IF v_op.club_camp_payment_id IS NOT NULL THEN -- ▶ 668: a camp's event, sign-up and record, the order every camp money writer takes
    PERFORM club_camp_record_lock(p.record_id) FROM club_camp_payments p WHERE p.id = v_op.club_camp_payment_id;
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
      -- ▶ 597 (review 2026-12-02, fix #1): a part refund (a withdrawal, a by-hand part, a Stripe-dashboard part) already took its
      -- share back by its own posted lines. The dispute takes back only what the books still hold, never that share a second time.
      SELECT v_in - coalesce(sum(e.amount), 0) INTO v_in FROM club_event_refunds r
        JOIN accounting_entries e ON e.id IN (r.tickets_entry_id, r.fee_entry_id)
       WHERE r.payment_id = v_m.id AND e.status = 'posted';
      SELECT v_tax - coalesce(sum(e.amount), 0) INTO v_tax FROM club_event_refunds r
        JOIN accounting_entries e ON e.id = r.tax_entry_id
       WHERE r.payment_id = v_m.id AND e.status = 'posted';
      v_in := greatest(v_in, 0); v_tax := greatest(v_tax, 0);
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
    -- ▶ 634 (O0-1): the bank has given the money back, so a refund of it that has not gone out never goes. Void, never by hand.
    IF v_m.id IS NOT NULL THEN
      FOR v_void IN
        UPDATE club_event_refunds r SET status = 'void', voided_at = now()
         WHERE r.payment_id = v_m.id AND r.reason <> 'late_payment'
           AND (r.status IN ('by_hand', 'waiting') OR (r.status = 'pending' AND r.stripe_refund_id IS NULL))
        RETURNING r.*
      LOOP
        v_voided := v_voided + 1;
        IF v_void.reason IN ('cancel', 'take_off') THEN PERFORM club_event_refund_ends_signup(v_void); END IF;
      END LOOP;
    END IF;
  ELSIF v_op.flow = 'camp' THEN                                                         -- ▶ 668
    v_camp := club_camp_payment_reversed(v_op.club_camp_payment_id, v_card);
    v_taken := (v_camp ->> 'taken')::numeric; v_entry := (v_camp ->> 'entryId')::uuid; v_voided := (v_camp ->> 'voided')::int;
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
    IF v_op.flow = 'event' THEN -- ▶ 597: an event's refunds are the club's own, in club_event_refunds (online_payment_refunds is empty for it)
      SELECT v_op.fee_amount - coalesce(sum(r.fee_back_cents), 0) / 100.0 INTO v_fee_left
        FROM club_event_refunds r
       WHERE r.payment_id = v_op.club_event_payment_id AND r.status = 'succeeded' AND r.reason <> 'late_payment';
    ELSIF v_op.flow = 'camp' THEN -- ▶ 668: what of the family's fee its refunds have not already sent back
      SELECT v_op.fee_amount - coalesce(sum(t.fee_cents), 0) / 100.0 INTO v_fee_left
        FROM club_camp_refund_parts t WHERE t.payment_id = v_op.club_camp_payment_id AND t.status = 'succeeded';
    ELSE
      SELECT v_op.fee_amount - coalesce(sum(r.fee_refunded), 0) INTO v_fee_left
        FROM online_payment_refunds r
       WHERE r.online_payment_id = v_op.id AND (r.booked_at IS NOT NULL OR r.status = 'succeeded');
    END IF;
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
    'feeEntryId', v_fee_entry, -- ▶ 501
    'refundsVoided', v_voided); -- ▶ 634
END $function$;
revoke all on function public.online_payment_reverse(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.online_payment_reverse(uuid, text, text, text) to service_role;

CREATE OR REPLACE FUNCTION public.online_payment_dispute_apply(p_online_payment uuid, p_dispute text, p_status text, p_reason text, p_amount numeric, p_held numeric, p_due_by timestamp with time zone, p_answered boolean, p_stripe_fee numeric, p_fee_paid_from text, p_livemode boolean, p_opened_at timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_op public.online_payments%ROWTYPE; v_d public.online_payment_disputes%ROWTYPE; v_prev text; v_created boolean := false;
  v_rev jsonb; v_lost_now boolean := false; v_won_back boolean := false; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_child jsonb; v_entry uuid; v_refusal text; v_back jsonb := '[]'::jsonb; v_refused jsonb := '[]'::jsonb;
  v_row public.tournament_team_payments%ROWTYPE; v_amt numeric(12,2); v_put numeric(12,2); v_closed timestamptz;
  v_stale boolean := false; v_fee numeric; v_paid numeric; v_over numeric(12,2) := 0; v_owed numeric; v_refunded numeric(12,2);
  v_reg public.league_registrations%ROWTYPE; v_lost_entry uuid;
  v_event_refunded int; v_event_charge int; -- ▶ 655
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
  -- ▶ 634 (/accounting Session B SHOULD 3): a club event's sign-up before its record, as Cancel and a refund's answer take them
  -- (event → sign-up → record). A lost dispute now voids a waiting refund and ends its sign-up, and Cancel now runs during a dispute.
  IF v_op.club_event_payment_id IS NOT NULL THEN
    PERFORM 1 FROM club_event_signups s
     WHERE s.id = (SELECT m.signup_id FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id) FOR UPDATE;
  END IF;
  -- ▶ 584: a club event's record before its payment, the order every event money writer takes (mig 581's land, cost and
  -- reversal); a lost dispute racing the Stripe-fee booking no longer deadlocks.
  IF v_op.club_event_payment_id IS NOT NULL THEN PERFORM 1 FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE; END IF;
  IF v_op.club_camp_payment_id IS NOT NULL THEN -- ▶ 668: a camp's event, sign-up and record, the order every camp money writer takes
    PERFORM club_camp_record_lock(p.record_id) FROM club_camp_payments p WHERE p.id = v_op.club_camp_payment_id;
  END IF;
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
    ELSIF v_op.flow = 'camp' THEN -- ▶ 668: the lines come back and the payment stands again
      v_back := club_camp_payment_restored(v_op.club_camp_payment_id);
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
    IF v_op.flow = 'event' THEN
      -- ▶ 655: a club event's refunds are club_event_refunds (cents), read as club_event_refund_done reads them: the club's
      -- succeeded refunds (never FieldLogicHQ's late-payment one) against what the family was charged.
      SELECT coalesce(sum(r.amount_cents), 0)::int INTO v_event_refunded FROM club_event_refunds r
       WHERE r.payment_id = v_op.club_event_payment_id AND r.status = 'succeeded' AND r.reason <> 'late_payment';
      SELECT m.total_cents + CASE WHEN m.fee_payer = 'family' AND m.rail IS NOT NULL AND m.received_again_at IS NULL
                                  THEN m.fee_cents ELSE 0 END
        INTO v_event_charge FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id;
      UPDATE online_payments SET status = CASE WHEN v_event_refunded > 0 AND v_event_refunded >= v_event_charge THEN 'refunded'
        WHEN v_event_refunded > 0 THEN 'partly_refunded' ELSE 'paid' END, updated_at = now()
      WHERE id = v_op.id;
    ELSIF v_op.flow = 'camp' THEN -- ▶ 668
      UPDATE online_payments SET status = club_camp_online_status(v_op.club_camp_payment_id), updated_at = now() WHERE id = v_op.id;
    ELSIF v_op.flow <> 'sponsorship' THEN   -- ▶ 532: a sponsorship's payment state follows its own refunds, untouched here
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
END $function$;
revoke all on function public.online_payment_dispute_apply(uuid, text, text, text, numeric, numeric, timestamp with time zone, boolean, numeric, text, boolean, timestamp with time zone) from public, anon, authenticated;
grant execute on function public.online_payment_dispute_apply(uuid, text, text, text, numeric, numeric, timestamp with time zone, boolean, numeric, text, boolean, timestamp with time zone) to service_role;

commit;

notify pgrst, 'reload schema';
