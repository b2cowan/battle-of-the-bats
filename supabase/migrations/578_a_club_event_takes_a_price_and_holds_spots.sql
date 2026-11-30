-- 578_a_club_event_takes_a_price_and_holds_spots.sql
--
-- Board Ready Stage 5, Part 4, Session 2: paid events — the price, and spots held while the club is paid directly.
-- Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md "Session 2"; plan BOARD_READY_PLAN.md §5 Stage 5,
-- round 2 rulings 20–33 and "Part 4 Session 1 drawn 2026-11-30" rulings 1–13 (all A).
--
-- ⚠ PAID EVENTS HAVE THEIR OWN SWITCH (lib/paid-events-open.ts), CLOSED OFF THE LOCAL DEV SERVER. This migration still goes to
-- production BEFORE whatever release carries Part 4's code (the free events release included), and it must be safe there with
-- the switch closed and with older code running:
--   · the six-argument club_event_signup_place (the only one older code knows) REFUSES a priced event as closed (ES001, which
--     older code already words as "Sign-ups for this event have closed."). It never falls back to free. Only the new seven-
--     argument form, which the code calls while the switch is open, takes a price.
--   · nothing here is offered to a club: the books heading "Club events" is made for a club only by its first Mark received.
--   · the refund policy's new home mirrors the payouts row both ways, so every shipped reader and writer is unchanged.
--   · a registered club's GST/HST row gains the day it took effect, filled by itself, so Sponsorships' shipped save is unchanged.
--
--   club_refund_policies        NEW (ruling 4): the club's ONE refund policy, stored apart from Stripe. Backfilled from
--                               org_payment_accounts.refund_policy and kept equal to it both ways (two triggers).
--   club_sponsorship_settings   NEW column gst_hst_registered_from (ruling 10: "Registration keeps the day it took effect").
--   club_events                 NEW columns: price_kind (free / one / adult_child), price_cents, price_adult_cents,
--                               price_child_cents, tax_class (taxable / exempt), hold_days, how_to_pay (ruling 5).
--   club_event_signups          state WIDENED: 'released' (ruling 7: the hold ran out and the spots went back).
--   club_event_payments         NEW (ruling 1): a paid sign-up's money record, APART from the sign-up so the clean-up and
--                               Take off the list can't reach it: the contact, the counts and prices, the tax as it was that
--                               day, the policy the family read, the hold, and how and when paid. Kept while the club exists.
--   club_event_payment_marks    NEW (ruling 8, AMEND 3): every Mark received and its undo, append-only, with who and when.
--   club_event_money_words      NEW: the club's books heading "Club events" with its item Event tickets, made by the club's
--                               first Mark received (ruling 30; "GST/HST collected" is the shipped category key; the heading's
--                               own Payment processing item arrives with Session 3's card fee, which is what writes it).
--
-- Errors (lib/club-event-signup-server.ts and lib/club-event-money-server.ts word each):
--   ES001 closed (now also: a priced event through the six-argument form) · ES006 the hold has ended · ES013 a priced event
--   is not ready (no refund policy, no How families pay, or no tax rate for a taxable one) · ES014 the total or tax differs
--   from what the family read on the check step · ES020 paid to free while anyone
--   with a price is coming (detail: people) · ES021 delete refused, money has moved · ES022 cancel refused while anyone has
--   paid (detail: sign-ups) · ES030 a paid sign-up can't end or be taken off until refunds exist (Session 4) · ES031 a paid
--   sign-up's people can't change · ES032 no spots left to put a released sign-up back (detail: spots left) · ES033 the
--   sign-up has ended · ES034 the event is cancelled · ES035 already marked received · ES036 not marked received · ES037 a
--   payment the window can't take (day, how).
--
-- Server-only (326's shape): RLS on, no policies; the new money tables are READ-ONLY to service_role and written only by the
-- SECURITY DEFINER functions here (528's pattern), each with its own search_path pin (mig 554). Lock order everywhere: the
-- event, then the sign-up, then the payment. Days are the club's (America/Toronto). Functions and triggers are invisible to
-- check:migrations (MANUAL_PROD_STEPS.json). ORDER on production: after 569. Re-runnable.

begin;
set local lock_timeout = '15s';

-- ─── 1 · The club's one refund policy (ruling 4) ────────────────────────────────────────────────────────────────────

create table if not exists public.club_refund_policies (
  org_id      uuid primary key references public.organizations(id) on delete cascade,
  policy      text not null check (char_length(btrim(policy)) between 1 and 300),
  updated_by  uuid references auth.users(id) on delete set null,
  updated_at  timestamptz not null default now()
);
alter table public.club_refund_policies enable row level security;
revoke all on public.club_refund_policies from anon, authenticated;
grant all on public.club_refund_policies to service_role;
comment on table public.club_refund_policies is
  'The club''s ONE refund policy (Board Ready Stage 5 Part 4 ruling 4, mig 578): stored apart from Stripe, so a club that only records payments has one. Changed by the owner (Settings › Refund policy, or the first time in the event window). Kept equal to org_payment_accounts.refund_policy both ways (triggers), so the Payouts card and every pay page read the same words. A paid event sign-up keeps the words its family read (club_event_payments.refund_policy).';

insert into public.club_refund_policies (org_id, policy, updated_at)
select a.org_id, btrim(a.refund_policy), coalesce(a.updated_at, now())
  from public.org_payment_accounts a
 where nullif(btrim(a.refund_policy), '') is not null
on conflict (org_id) do nothing;

-- The payouts row → the policy's home (the shipped Payouts card and connect write the payouts row).
create or replace function public.club_refund_policy_from_payouts()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if nullif(btrim(new.refund_policy), '') is null then return new; end if;
  insert into club_refund_policies (org_id, policy, updated_at) values (new.org_id, btrim(new.refund_policy), now())
  on conflict (org_id) do update set policy = excluded.policy, updated_at = now()
   where club_refund_policies.policy is distinct from excluded.policy;
  return new;
end $$;
revoke all on function public.club_refund_policy_from_payouts() from public, anon, authenticated;
drop trigger if exists club_refund_policy_from_payouts on public.org_payment_accounts;
create trigger club_refund_policy_from_payouts after insert or update of refund_policy on public.org_payment_accounts
  for each row execute function public.club_refund_policy_from_payouts();

-- The policy's home → the payouts row (Settings › Refund policy writes the home).
create or replace function public.club_refund_policy_to_payouts()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update org_payment_accounts set refund_policy = new.policy, updated_at = now()
   where org_id = new.org_id and refund_policy is distinct from new.policy;
  return new;
end $$;
revoke all on function public.club_refund_policy_to_payouts() from public, anon, authenticated;
drop trigger if exists club_refund_policy_to_payouts on public.club_refund_policies;
create trigger club_refund_policy_to_payouts after insert or update of policy on public.club_refund_policies
  for each row execute function public.club_refund_policy_to_payouts();

-- ─── 2 · The day a club's GST/HST registration took effect (ruling 10) ──────────────────────────────────────────────

alter table public.club_sponsorship_settings add column if not exists gst_hst_registered_from date;
update public.club_sponsorship_settings
   set gst_hst_registered_from = (updated_at at time zone 'America/Toronto')::date
 where gst_hst_registered and gst_hst_registered_from is null;

-- Sponsorships' shipped switch sets only the fact; the day fills itself (today), and goes with the registration.
create or replace function public.club_gst_hst_registered_from()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not new.gst_hst_registered then
    new.gst_hst_registered_from := null;
  elsif new.gst_hst_registered_from is null then
    new.gst_hst_registered_from := (now() at time zone 'America/Toronto')::date;
  end if;
  return new;
end $$;
revoke all on function public.club_gst_hst_registered_from() from public, anon, authenticated;
drop trigger if exists club_gst_hst_registered_from on public.club_sponsorship_settings;
create trigger club_gst_hst_registered_from before insert or update on public.club_sponsorship_settings
  for each row execute function public.club_gst_hst_registered_from();

alter table public.club_sponsorship_settings drop constraint if exists club_sponsorship_settings_registered_from;
alter table public.club_sponsorship_settings add constraint club_sponsorship_settings_registered_from
  check (gst_hst_registered = (gst_hst_registered_from is not null));
comment on column public.club_sponsorship_settings.gst_hst_registered_from is
  'The day the club''s GST/HST registration took effect (Board Ready Stage 5 Part 4 ruling 10, mig 578). Null exactly when not registered; filled with today when the registration is switched on without one. A paid event sign-up is taxed only on or after it. Settings › GST/HST changes it; Sponsorships'' Invoice details keeps its switch for the same fact.';

-- ─── 3 · An event's price (ruling 5) ────────────────────────────────────────────────────────────────────────────────

alter table public.club_events add column if not exists price_kind text not null default 'free';
alter table public.club_events add column if not exists price_cents integer;
alter table public.club_events add column if not exists price_adult_cents integer;
alter table public.club_events add column if not exists price_child_cents integer;
alter table public.club_events add column if not exists tax_class text not null default 'taxable';
alter table public.club_events add column if not exists hold_days integer not null default 7;
alter table public.club_events add column if not exists how_to_pay text;

alter table public.club_events drop constraint if exists club_events_price_kind;
alter table public.club_events add constraint club_events_price_kind check (price_kind in ('free', 'one', 'adult_child'));
alter table public.club_events drop constraint if exists club_events_prices_range;
alter table public.club_events add constraint club_events_prices_range check (
  (price_cents is null or price_cents between 0 and 1000000)
  and (price_adult_cents is null or price_adult_cents between 0 and 1000000)
  and (price_child_cents is null or price_child_cents between 0 and 1000000));
alter table public.club_events drop constraint if exists club_events_prices_whole;
alter table public.club_events add constraint club_events_prices_whole check (
  price_kind = 'free'
  or (price_kind = 'one' and price_cents is not null)
  or (price_kind = 'adult_child' and price_adult_cents is not null and price_child_cents is not null));
alter table public.club_events drop constraint if exists club_events_tax_class;
alter table public.club_events add constraint club_events_tax_class check (tax_class in ('taxable', 'exempt'));
alter table public.club_events drop constraint if exists club_events_hold_days_range;
alter table public.club_events add constraint club_events_hold_days_range check (hold_days between 1 and 60);
alter table public.club_events drop constraint if exists club_events_how_to_pay_len;
alter table public.club_events add constraint club_events_how_to_pay_len check (how_to_pay is null or char_length(btrim(how_to_pay)) between 1 and 300);

comment on column public.club_events.price_kind is
  'Free, One price, or Adult and Child (ruling 5; no other kinds in Part 4). A priced event takes sign-ups only through the seven-argument club_event_signup_place, which the code calls while paid events are open (lib/paid-events-open.ts); the six-argument form refuses it as closed. Prices include tax (ruling 29).';
comment on column public.club_events.price_cents is 'One price, in cents ($0.00 allowed). Kept while another kind is chosen.';
comment on column public.club_events.price_adult_cents is 'Adult and Child: the adult price, in cents ($0.00 allowed).';
comment on column public.club_events.price_child_cents is 'Adult and Child: the child price, in cents ($0.00 allowed).';
comment on column public.club_events.tax_class is
  'GST/HST on this event''s tickets: taxable (the default for Banquet, AGM and Other, ruling 28) or exempt. Applies only while the club is registered (club_sponsorship_settings), from the day it took effect. A change is for new sign-ups only: each sign-up keeps its own (club_event_payments).';
comment on column public.club_events.hold_days is
  '"Hold spots for": the days a family has to pay the club directly; spots are held to the end of the sign-up day plus these days, never past Sign up by (ruling 7).';
comment on column public.club_events.how_to_pay is
  '"How families pay" (a club that records payments): what a family reads after it signs up. A priced event takes no sign-up without it.';

-- Paid to free is refused while anyone with a price is coming (ruling 5); free to paid is allowed (those signed up stay free).
-- Delete is refused once anyone is held or has paid, even if refunded since (ruling 8). Until Session 4 builds refunds, a
-- cancel is refused while anyone has paid (the shipped cancel email would tell a paying family "nothing you need to do").
create or replace function public.club_events_money_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n int;
begin
  if tg_op = 'DELETE' then
    -- The organization itself going (its cascade) takes its events with it: its money records go with the organization.
    if not exists (select 1 from organizations o where o.id = old.org_id) then return old; end if;
    if exists (select 1 from club_event_payments m where m.event_id = old.id
                and (m.state in ('held', 'paid') or exists (select 1 from club_event_payment_marks k where k.payment_id = m.id))) then
      raise exception using errcode = 'ES021', message = 'club_event_money_has_moved';
    end if;
    -- The event goes (no money moved): a record never marked received forgets its contact now, as the clean-up would have.
    update club_event_payments m set contact_name = null, contact_email = null, updated_at = now()
     where m.event_id = old.id and m.contact_email is not null
       and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received');
    return old;
  end if;
  if old.price_kind <> 'free' and new.price_kind = 'free' then
    select count(*)::int into v_n
      from club_event_signup_people p
      join club_event_signups s on s.id = p.signup_id and s.state = 'coming'
      join club_event_payments m on m.signup_id = s.id and m.state in ('held', 'paid')
     where p.event_id = new.id and p.coming;
    if v_n > 0 then raise exception using errcode = 'ES020', message = 'club_event_priced_people_coming', detail = v_n::text; end if;
  end if;
  if old.cancelled_at is null and new.cancelled_at is not null then
    select count(*)::int into v_n
      from club_event_payments m join club_event_signups s on s.id = m.signup_id and s.state = 'coming'
     where m.event_id = new.id and m.state = 'paid';
    if v_n > 0 then raise exception using errcode = 'ES022', message = 'club_event_paid_signups', detail = v_n::text; end if;
  end if;
  return new;
end $$;
revoke all on function public.club_events_money_guard() from public, anon, authenticated;

-- ─── 4 · A sign-up whose hold ran out (ruling 7) ────────────────────────────────────────────────────────────────────

alter table public.club_event_signups drop constraint if exists club_event_signups_state_check;
alter table public.club_event_signups add constraint club_event_signups_state_check
  check (state in ('coming', 'not_coming', 'taken_off', 'released'));
comment on column public.club_event_signups.state is
  'coming; not_coming (the family''s "Can''t come anymore"); taken_off (the club''s "Take off the list"); released (mig 578, ruling 7: a paid sign-up''s hold ran out unpaid and its spots went back — names, contact and answers kept until the clean-up, so a late Mark received can put it back while spots remain).';

-- ─── 5 · The money record and its marks (rulings 1, 7, 8) ───────────────────────────────────────────────────────────

create table if not exists public.club_event_payments (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  -- The event and the sign-up may go (a delete with no money moved; the clean-up; Take off the list): the record stays.
  event_id         uuid references public.club_events(id) on delete set null,
  signup_id        uuid unique references public.club_event_signups(id) on delete set null,
  event_name       text not null check (char_length(btrim(event_name)) between 1 and 100),
  event_starts_on  date not null,
  ref              text not null check (ref ~ '^[A-Z0-9]{6,12}$'),
  -- The payer (ruling 1: "the contact who paid"). Cleared by the clean-up on a record nobody ever marked received (/legal
  -- 2026-11-30 MUST-FIX 2: an unpaid hold rides the sign-up's own clock); kept with the payment record otherwise.
  contact_name     text check (contact_name is null or char_length(btrim(contact_name)) between 1 and 100),
  contact_email    text check (contact_email is null or char_length(contact_email) between 3 and 254),
  -- The prices and counts as they were on the sign-up (ruling 5: a later change is for new sign-ups). For One price both
  -- unit prices are the one price.
  price_kind       text not null check (price_kind in ('one', 'adult_child')),
  adult_count      integer not null check (adult_count between 0 and 50),
  child_count      integer not null check (child_count between 0 and 50),
  adult_cents      integer not null check (adult_cents between 0 and 1000000),
  child_cents      integer not null check (child_cents between 0 and 1000000),
  total_cents      integer not null check (total_cents >= 0),
  -- The tax as it was that day (/accounting): taxable (registered, in effect, the event taxable), exempt (registered, the
  -- event exempt), none (not registered). Worked ONCE on the total, inside it (ruling 29).
  tax_class        text not null check (tax_class in ('taxable', 'exempt', 'none')),
  tax_name         text check (tax_name is null or tax_name in ('GST', 'HST')),
  tax_rate_bp      integer check (tax_rate_bp is null or tax_rate_bp between 1 and 3000),
  tax_cents        integer not null default 0 check (tax_cents >= 0 and tax_cents <= total_cents),
  tax_number       text check (tax_number is null or tax_number ~ '^[0-9]{9}RT[0-9]{4}$'),
  seller_name      text not null check (char_length(btrim(seller_name)) between 1 and 200),
  -- What the family read before it held its spots (ruling 4 /legal: "the words a family saw stay with its sign-up").
  refund_policy    text not null check (char_length(btrim(refund_policy)) between 1 and 300),
  how_to_pay       text not null check (char_length(btrim(how_to_pay)) between 1 and 300),
  -- held → paid (Mark received) / released (the hold ran out) / ended (Can't come anymore, Take off the list, or nothing
  -- left owing). paid → held only through an undo (a visible mark, never a delete).
  state            text not null default 'held' check (state in ('held', 'paid', 'released', 'ended')),
  held_until       timestamptz not null,
  paid_on          date,
  paid_method      text check (paid_method is null or paid_method in ('etransfer', 'cash', 'cheque', 'other')),
  released_at      timestamptz,
  release_emailed_at timestamptz,
  ended_at         timestamptz,
  ended_by         text check (ended_by is null or ended_by in ('family', 'club', 'nothing_owed')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint club_event_payments_paid_whole check ((state = 'paid') = (paid_on is not null) and (paid_on is null) = (paid_method is null)),
  constraint club_event_payments_ended_whole check ((state = 'ended') = (ended_at is not null) and (ended_at is null) = (ended_by is null)),
  constraint club_event_payments_tax_whole check (
    (tax_class = 'taxable') = (tax_rate_bp is not null) and (tax_rate_bp is null) = (tax_name is null)
    and (tax_class = 'none') = (tax_number is null) and (tax_class = 'taxable' or tax_cents = 0))
);
-- Re-runnable on a database that took the first draft of this migration (dev, 2026-11-30): the contact may be cleared.
alter table public.club_event_payments alter column contact_name drop not null;
alter table public.club_event_payments alter column contact_email drop not null;
alter table public.club_event_payments drop constraint if exists club_event_payments_contact_whole;
alter table public.club_event_payments add constraint club_event_payments_contact_whole check ((contact_name is null) = (contact_email is null));
create index if not exists club_event_payments_org_idx on public.club_event_payments (org_id, created_at);
create index if not exists club_event_payments_event_idx on public.club_event_payments (event_id) where event_id is not null;
create index if not exists club_event_payments_held_idx on public.club_event_payments (held_until) where state = 'held';

create table if not exists public.club_event_payment_marks (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  payment_id      uuid not null references public.club_event_payments(id) on delete cascade,
  act             text not null check (act in ('received', 'undone')),
  -- received: the day, how, and its General-ledger lines; undone: the received mark it undoes.
  received_on     date,
  method          text check (method is null or method in ('etransfer', 'cash', 'cheque', 'other')),
  reference       text check (reference is null or char_length(btrim(reference)) between 1 and 60),
  amount_cents    integer check (amount_cents is null or amount_cents >= 0),
  income_entry_id uuid references public.accounting_entries(id) on delete set null,
  tax_entry_id    uuid references public.accounting_entries(id) on delete set null,
  undoes_mark_id  uuid references public.club_event_payment_marks(id) on delete set null,
  by_user         uuid references auth.users(id) on delete set null,
  by_name         text not null check (char_length(btrim(by_name)) between 1 and 120),
  at              timestamptz not null default now(),
  constraint club_event_payment_marks_whole check (
    (act = 'received') = (received_on is not null and method is not null and amount_cents is not null)
    and (act = 'undone') = (undoes_mark_id is not null))
);
create index if not exists club_event_payment_marks_payment_idx on public.club_event_payment_marks (payment_id, at);
create index if not exists club_event_payment_marks_org_id_idx on public.club_event_payment_marks (org_id);

-- A durable setting, as house league's season word (mig 371): its NO ACTION keys keep the heading and its item from being
-- deleted while the club's event money files under them; a merge of words re-points it (lib/coach-budget-item-usage.ts).
create table if not exists public.club_event_money_words (
  org_id           uuid primary key references public.organizations(id) on delete cascade,
  category_id      uuid not null references public.budget_categories(id),
  tickets_item_id  uuid not null references public.budget_items(id),
  created_at       timestamptz not null default now()
);

alter table public.club_event_payments enable row level security;
revoke all on public.club_event_payments from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_payments — read-only to the server by design; every write is a SECURITY DEFINER function in mig 578
grant select on public.club_event_payments to service_role;
alter table public.club_event_payment_marks enable row level security;
revoke all on public.club_event_payment_marks from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_payment_marks — read-only to the server by design; written only by club_event_payment_received / _undo (mig 578)
grant select on public.club_event_payment_marks to service_role;
alter table public.club_event_money_words enable row level security;
revoke all on public.club_event_money_words from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_money_words — read-only to the server by design; written only by club_event_money_word (mig 578)
grant select on public.club_event_money_words to service_role;

comment on table public.club_event_payments is
  'A PAID club event sign-up''s money record (Board Ready Stage 5 Part 4 ruling 1, mig 578), kept APART from the sign-up for as long as the club exists (never less than six years): the contact who paid (cleared by the clean-up on a record never marked received), the counts and prices, the tax as it was that day, the refund policy the family read, the hold, and how and when it was paid. The clean-up, Take off the list and a deletion request remove the sign-up''s names and answers, never this. A sign-up totalling $0.00 has none (it is free). Written only by mig 578''s functions; service role reads.';
comment on table public.club_event_payment_marks is
  'Every Mark received on a paid event sign-up and every undo of one (ruling 8: "undone by a visible entry, never deleted"; /legal AMEND 3: who and when). Append-only; written only by club_event_payment_received / club_event_payment_undo.';
comment on table public.club_event_money_words is
  'The club''s books heading "Club events" with its item Event tickets (ruling 30), made by the club''s first Mark received (club_event_money_word) — never seeded, so no club is offered it before paid events open. Its tax is the shipped "GST/HST collected" category key; its Payment processing item arrives with Session 3''s card fee. NO ACTION keys, as league_season_fee_words: the words can''t be deleted while event money files under them.';

drop trigger if exists club_events_money_guard on public.club_events;
create trigger club_events_money_guard before update of price_kind, cancelled_at or delete on public.club_events
  for each row execute function public.club_events_money_guard();

-- ─── 6 · The rules the functions share ──────────────────────────────────────────────────────────────────────────────

-- Tax inside a price (ruling 29, /accounting): worked once on the total, rounded half up. lib/club-event-price.ts is the same.
create or replace function public.club_event_tax_inside(p_total integer, p_bp integer)
returns integer language sql immutable set search_path = public, pg_temp as $$
  select case when p_bp is null or p_bp <= 0 or p_total <= 0 then 0
              else round(p_total::numeric * p_bp / (10000 + p_bp))::int end
$$;
revoke all on function public.club_event_tax_inside(integer, integer) from public, anon, authenticated;
grant execute on function public.club_event_tax_inside(integer, integer) to service_role;

-- People coming: a hold that has run out counts for nothing from that moment (ruling 7), before the job releases it.
create or replace function public.club_event_people_coming(p_event uuid)
returns integer language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int
    from club_event_signup_people p
    join club_event_signups s on s.id = p.signup_id
   where p.event_id = p_event and p.coming and s.state = 'coming'
     and not exists (select 1 from club_event_payments m
                      where m.signup_id = s.id and m.state = 'held' and m.held_until <= now())
$$;

-- ─── 7 · Signing up, with a price ───────────────────────────────────────────────────────────────────────────────────
-- p_paid: null from the six-argument form (older code, or the code while paid events are closed): a priced event is closed.
-- From the code while open: { taxRateBp, taxName } for the club's province today (lib/gst-hst-rates.ts), or {} with none,
-- and { expectTotal, expectTax }: the cents the family read on the check step; a sign-up that would hold at any other figure
-- is refused (ES014, the code shows the new figures) — checked here, inside the lock, never only before the call.
-- Everything else a paid sign-up keeps is read here, inside the event's lock: the prices, the tax setting, the registration
-- and its day, the number, the refund policy, How families pay and the hold. A total of $0.00 is free (ruling 6): no record.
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
  v_policy text; v_seller text;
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

  -- The price, before anything is written: a priced event that isn't ready refuses (ES013), never falls back to free.
  if v_event.price_kind <> 'free' then
    select count(*) filter (where not (x->>'child')::boolean), count(*) filter (where (x->>'child')::boolean)
      into v_adults, v_children from jsonb_array_elements(p_people) x;
    v_ua := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_adult_cents end;
    v_uc := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_child_cents end;
    v_total := v_adults * v_ua + v_children * v_uc;
  end if;
  if v_total > 0 then
    select r.policy into v_policy from club_refund_policies r where r.org_id = p_org;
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
    if nullif(btrim(v_event.how_to_pay), '') is null then
      raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'how_to_pay';
    end if;
    select o.name into v_seller from organizations o where o.id = p_org;
  end if;
  if p_paid ? 'expectTotal' and (nullif(p_paid->>'expectTotal', '')::int is distinct from v_total
                                 or coalesce(nullif(p_paid->>'expectTax', '')::int, 0) <> v_tax) then
    raise exception using errcode = 'ES014', message = 'club_event_price_changed';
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
      tax_class, tax_name, tax_rate_bp, tax_cents, tax_number, seller_name, refund_policy, how_to_pay, held_until)
    values (p_org, p_event, v_signup, v_event.name, v_event.starts_on, p_ref, btrim(p_contact->>'name'), v_email,
      v_event.price_kind, v_adults, v_children, v_ua, v_uc, v_total,
      v_class, v_tax_name, v_bp, v_tax, case when v_class = 'none' then null else v_number end, v_seller, v_policy,
      btrim(v_event.how_to_pay),
      -- Held to the end of the sign-up day plus the club's days, or the end of Sign up by if sooner (ruling 7).
      least(((v_today + v_event.hold_days + 1)::timestamp at time zone 'America/Toronto'), club_event_signups_close_at(v_event)));
  end if;

  return v_signup;
end $$;
revoke all on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) to service_role;

-- The six-argument form (mig 569's, the only one older code calls): a free sign-up as before; a priced event is closed.
create or replace function public.club_event_signup_place(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_people jsonb, p_answers jsonb
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return club_event_signup_place(p_org, p_event, p_ref, p_contact, p_people, p_answers, null::jsonb);
end $$;
revoke all on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb) to service_role;

-- ─── 8 · Change your answers, with money on it (ruling 6) ───────────────────────────────────────────────────────────
-- mig 569's, plus: a HELD sign-up whose person comes off owes less (the counts, the total and its tax worked again; nothing
-- left owing ends the record and the sign-up stays, free); a PAID one changes answers only (ES031); a hold that has run out
-- reads as ended (ES006).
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
  if found and v_m.state = 'paid' and exists (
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

  if v_m.id is not null and v_m.state = 'held' then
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

-- ─── 9 · A sign-up ends, with money on it (rulings 6 and 8) ─────────────────────────────────────────────────────────
-- mig 569's, plus: a HELD sign-up ends at once (Can't come anymore, or Take off the list) and its record says so; a PAID one
-- is refused until Session 4 builds refunds (ES030: "Refund and take off the list" replaces the door then).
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
  if found and v_m.state = 'paid' then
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
  -- Take off the list removes the contact at once (ruling 5); an unpaid money record forgets it too (/review 2026-11-30).
  update club_event_payments m set contact_name = null, contact_email = null, updated_at = now()
   where m.signup_id = p_signup and m.contact_email is not null
     and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received');
  update club_event_signups
     set state = 'taken_off', contact_name = null, contact_email = null, ended_at = coalesce(ended_at, now()), updated_at = now()
   where id = p_signup;
  return 'taken_off';
end $$;

-- ─── 10 · The books heading, made by the first Mark received (ruling 30) ────────────────────────────────────────────
-- 372's shape: read with no lock; only making it takes an ADVISORY lock per club. A club category of exactly this name is it.
create or replace function public.club_event_money_word(p_org uuid)
returns table(category_id uuid, tickets_item_id uuid)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  select w.category_id, w.tickets_item_id into category_id, tickets_item_id
    from club_event_money_words w where w.org_id = p_org;
  if tickets_item_id is not null then return next; return; end if;
  perform pg_advisory_xact_lock(hashtextextended('club_event_money_word:' || p_org::text, 0));
  select w.category_id, w.tickets_item_id into category_id, tickets_item_id
    from club_event_money_words w where w.org_id = p_org;
  if tickets_item_id is not null then return next; return; end if;

  select c.id into category_id from budget_categories c
   where c.org_id = p_org and c.scope = 'org' and c.team_id is null and lower(c.name) = 'club events'
   order by c.created_at limit 1;
  if category_id is null then
    insert into budget_categories(org_id, name, scope, is_default) values (p_org, 'Club events', 'org', false)
    returning id into category_id;
  end if;
  select i.id into tickets_item_id from budget_items i
   where i.category_id = club_event_money_word.category_id and i.direction = 'in' and lower(i.name) = 'event tickets' limit 1;
  if tickets_item_id is null then
    insert into budget_items(category_id, org_id, name, direction, actual_source, is_default)
    values (category_id, p_org, 'Event tickets', 'in', 'typed', false) returning id into tickets_item_id;
  end if;
  insert into club_event_money_words(org_id, category_id, tickets_item_id)
  values (p_org, category_id, tickets_item_id);
  return next;
end $$;
revoke all on function public.club_event_money_word(uuid) from public, anon, authenticated;
grant execute on function public.club_event_money_word(uuid) to service_role;

-- ─── 11 · Mark received, and its undo (rulings 2, 7, 8) ─────────────────────────────────────────────────────────────
-- The whole amount (no part payments: not planned), the day it came and how. A hold that has run out (released, or past its
-- time before the job ran) is put back only if spots remain (ES032). Two General-ledger lines under Club events: the tickets
-- (net of tax) under Event tickets, the tax under "GST/HST collected" — each naming the event and its day, never a person.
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
  select * into v_event from club_events e where e.id = v_m.event_id for update;
  select * into v_s from club_event_signups s where s.id = v_m.signup_id for update;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  -- Read again under the locks: the event or the sign-up may have gone since the first read.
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
      -- This sign-up's own people are not counted (its hold has run out), so they need room of their own.
      v_left := v_event.signup_spots - club_event_people_coming(v_event.id);
      if v_want > v_left then
        raise exception using errcode = 'ES032', message = 'club_event_no_spots', detail = greatest(v_left, 0)::text;
      end if;
    end if;
    update club_event_signups set state = 'coming', ended_at = null, updated_at = now() where id = v_s.id;
  end if;

  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_org) w;
  v_ledger := club_general_ledger(p_org);
  v_line := left(v_m.event_name, 160) || ', ' || to_char(v_m.event_starts_on, 'Mon FMDD, YYYY');
  v_how := case p_method when 'etransfer' then 'E-transfer' when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end
           || coalesce(' ' || nullif(btrim(p_reference), ''), '');
  if v_m.total_cents - v_m.tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, p_on, v_line, (v_m.total_cents - v_m.tax_cents) / 100.0, 'income', 'posted', 'event_tickets',
      'club_event', v_m.id, p_actor, v_cat, v_item, v_how, 'Reference ' || v_m.ref)
    returning id into v_income;
  end if;
  -- The tax is the club's to pass on, not its income: no budget word (mig 528's shape), so it is never filed under a heading.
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

-- A mistaken Mark received is undone by a visible entry, never deleted (ruling 7): its lines are voided with the reason, an
-- 'undone' mark records who and when, and the sign-up is held again until its own time (one that has run out reads as ended
-- at once, and the job releases it with its email).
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
  select * into v_mark from club_event_payment_marks k
   where k.payment_id = p_payment and k.act = 'received'
     and not exists (select 1 from club_event_payment_marks u where u.undoes_mark_id = k.id)
   order by k.at desc limit 1;
  update accounting_entries set status = 'void', void_reason = 'Marked received by mistake', voided_by = p_actor,
         voided_at = now(), updated_at = now()
   where id in (v_mark.income_entry_id, v_mark.tax_entry_id) and status <> 'void';
  insert into club_event_payment_marks(org_id, payment_id, act, undoes_mark_id, by_user, by_name)
  values (p_org, p_payment, 'undone', v_mark.id, p_actor, left(btrim(p_actor_name), 120));
  update club_event_payments set state = 'held', paid_on = null, paid_method = null, release_emailed_at = null, updated_at = now() where id = p_payment;
  return jsonb_build_object('payment_id', p_payment, 'state', 'held');
end $$;
revoke all on function public.club_event_payment_undo(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_undo(uuid, uuid, uuid, text) to service_role;

-- ─── 12 · Releasing unpaid spots (ruling 7), in the shipped six-hourly job ──────────────────────────────────────────
-- Every hold that has run out: the sign-up reads released (its names and answers stay until the clean-up), the record says
-- when. Returns what it released, so the job sends the one email ("Spots released", never on a cancelled event: that family
-- was told it is cancelled) and marks it sent. Locks in the shared order, skipping any held by a press in flight.
create or replace function public.club_event_holds_release()
returns table(payment_id uuid, org_id uuid, event_id uuid, signup_id uuid, cancelled boolean)
language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; v_m public.club_event_payments%rowtype; v_cancelled boolean;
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

-- ─── 13 · The clean-up, with money on it (ruling 1; /legal 2026-11-30 MUST-FIX 2) ─────────────────────────────────────
-- mig 569's, plus one step: when an event's sign-ups go, a money record that was never marked received forgets its contact
-- (the counts, prices and tax stay, naming no one). A record that was marked received keeps the payer with the payment.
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
     where m.event_id = r.id and m.contact_email is not null
       and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received');
    delete from club_event_signups where event_id = r.id;
    get diagnostics v_n = row_count;
    v_removed := v_removed + v_n;
  end loop;
  return v_removed;
end $$;
revoke all on function public.club_event_signup_sweep() from public, anon, authenticated;
grant execute on function public.club_event_signup_sweep() to service_role;

create or replace function public.club_event_release_emailed(p_payment uuid)
returns void language sql security definer set search_path = public, pg_temp as $$
  update club_event_payments set release_emailed_at = now() where id = p_payment and state = 'released'
$$;
revoke all on function public.club_event_release_emailed(uuid) from public, anon, authenticated;
grant execute on function public.club_event_release_emailed(uuid) to service_role;

commit;

notify pgrst, 'reload schema';
