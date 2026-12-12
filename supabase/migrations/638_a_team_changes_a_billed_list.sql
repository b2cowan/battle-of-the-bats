-- 638_a_team_changes_a_billed_list.sql
--
-- Board Ready Stage 5 Part 5 Session 3, part 3: a team changes a list that has a bill
-- (docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md "Session 3 part 3"; BOARD_READY_PLAN.md Stage 5 asks 76 to 81,
-- ruled 2026-12-12, all A; drawing BOARD_READY_STAGE5_P5_S3P3_DRAWINGS.html; /accounting S1 drawing review M1, M2, S1 to S4, S7).
--
-- The head coach changes a sent list on a priced event until sign-ups close. Ticks save as a DRAFT (any staff); a head coach
-- sends the changes. Adds reissue the bill as the next VERSION (a whole tax invoice by itself; the due day stays). Take-offs ask
-- the club: one open REQUEST per team list. The club's yes, and its own Remove a name, LOWER the bill: a credit note on a taxable
-- bill (paid or not: /accounting point 4, M1), the next version lower on an exempt or unregistered one (ask 81). Anything already
-- received above the lowered bill goes on Refund by hand; marking it given writes the club's two lines back and ONE line IN on the
-- team's book. A bill may now be paid in more than one press (ask 76): every We've sent it and Confirm received covers everything
-- not yet covered, each a dated PAY LINE.
--
-- 1. club_event_signups.team_priced (a list sent on a priced event changes through Send the changes), team_draft_at,
--    team_changed_at / _by_name.
-- 2. club_event_signup_people.pending ('add' | 'off', the draft), asked_off_at and request_id (a take-off asked of the club).
-- 3. club_event_team_requests: one open per list (ruling 79).
-- 4. club_event_team_bill_versions + club_event_payments.team_version / team_reissued_on: the bill's versions (version 1
--    written for every bill, now and by trigger). The payment row holds the CURRENT version's counts, total and tax.
-- 5. club_event_team_bill_pays: one row per covering press (the team's We've sent it and/or the club's Confirm received), with the
--    season that carries it (mig 318's rule, per line). It replaces club_event_payments.team_sent_* and
--    team_carried_by_program_year_id, which are RETIRED here: moved into pay lines and left null (dropped by a later migration,
--    once no release can read them). The season triggers move with them.
-- 6. club_event_credit_notes: a team's note stands without a refund (it is issued when the bill is lowered); it records the
--    version it reduces, the counts taken off and what is left to pay after it.
-- 7. club_event_refunds: reason 'team_take_off' (by hand, part, more than one per bill), team_entry_id (the team's line IN).
-- 8. The functions: the list write (re-created), We've sent it / Take it back (re-created, per line), Confirm received and Undo
--    for a team (the shared functions delegate), the club's answer, Take the request back, Remove a name, mark a team refund given,
--    and File it (re-files every standing team line).
--
-- Money rules, one place (/accounting S3): T(x) = the tax inside x at the bill's rate, half-up (club_event_tax_inside). Every
-- version's tax is T(its total); a credit note carries T(owed before) − T(owed after); a Confirm received's tax line is
-- T(paid after) − T(paid before); a refund given back carries T(paid before) − T(paid after). So bill tax less the notes' tax is
-- always T(what is owed), and the club's tax lines always add to T(what it kept).
--
-- Additive for a family's payment: every family path reads and writes as before.

begin;
set local lock_timeout = '15s';

-- ─── 1 · The list: priced, draft stamp, last change ─────────────────────────────────────────────────────────────────────

alter table public.club_event_signups add column if not exists team_priced boolean not null default false;
alter table public.club_event_signups add column if not exists team_draft_at timestamptz;
alter table public.club_event_signups add column if not exists team_changed_at timestamptz;
alter table public.club_event_signups add column if not exists team_changed_by_name text;
alter table public.club_event_signups drop constraint if exists club_event_signups_team_changed_by_name_check;
alter table public.club_event_signups add constraint club_event_signups_team_changed_by_name_check
  check (team_changed_by_name is null or char_length(btrim(team_changed_by_name)) between 1 and 120);
comment on column public.club_event_signups.team_priced is
  'A team list (mig 638): sent on a PRICED event, so after sending it changes only through Send the changes (adds bill, take-offs ask the club). A list sent while the event was free stays free (ruling 50). Backfilled true where a bill exists.';
comment on column public.club_event_signups.team_draft_at is
  'A team list (mig 638): the last draft save of a sent, priced list. The window sends back the stamp it read; a different one means someone else changed the list meanwhile (refused, nothing written).';
comment on column public.club_event_signups.team_changed_at is 'A team list (mig 638): when a head coach last sent changes ("{name} changed this list on {day}").';
comment on column public.club_event_signups.team_changed_by_name is 'A team list (mig 638): the head coach who last sent changes, as named then.';

update public.club_event_signups s set team_priced = true
 where s.kind = 'team' and exists (select 1 from public.club_event_payments m where m.signup_id = s.id and m.team_name is not null);

-- ─── 3 · A team's request to take people off (one open per list, ruling 79) ────────────────────────────────────────────

create table if not exists public.club_event_team_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  event_id uuid not null references public.club_events(id) on delete cascade,
  -- The 90-day clean-up deletes the list; its requests go with it (the bill keeps its credit notes, which hold no names).
  signup_id uuid not null references public.club_event_signups(id) on delete cascade,
  payment_id uuid references public.club_event_payments(id) on delete set null,
  state text not null default 'open' check (state in ('open', 'yes', 'no', 'taken_back', 'closed')),
  whole boolean not null default false,
  asked_at timestamptz not null default now(),
  asked_by uuid references auth.users(id) on delete set null,
  asked_by_name text not null check (char_length(btrim(asked_by_name)) between 1 and 120),
  answered_at timestamptz,
  answered_by uuid references auth.users(id) on delete set null,
  answered_by_name text check (answered_by_name is null or char_length(btrim(answered_by_name)) between 1 and 120),
  off_adults int check (off_adults is null or off_adults between 0 and 400),
  off_children int check (off_children is null or off_children between 0 and 400),
  lowered_cents int check (lowered_cents is null or lowered_cents >= 0),
  credit_note_id uuid references public.club_event_credit_notes(id) on delete set null,
  refund_id uuid references public.club_event_refunds(id) on delete set null,
  told_at timestamptz,
  created_at timestamptz not null default now(),
  constraint club_event_team_requests_answered check ((state in ('open', 'taken_back', 'closed')) or answered_at is not null)
);
create unique index if not exists club_event_team_requests_one_open on public.club_event_team_requests (signup_id) where state = 'open';
create index if not exists club_event_team_requests_org_idx on public.club_event_team_requests (org_id, event_id);
alter table public.club_event_team_requests enable row level security;
revoke all on public.club_event_team_requests from anon, authenticated;
grant select, insert, update, delete on public.club_event_team_requests to service_role;
comment on table public.club_event_team_requests is
  'A team''s request to take people off a BILLED list (Board Ready Stage 5 Part 5 part 3, mig 638; rulings 56, 79). One open per list; more take-offs join it; the head coach may take it back until the club answers. Holds counts and money, never names (the names are the list''s rows, request_id). Written only by functions.';

-- ─── 2 · The draft and the asked take-offs, on the list's rows ─────────────────────────────────────────────────────────

alter table public.club_event_signup_people add column if not exists pending text;
alter table public.club_event_signup_people add column if not exists asked_off_at timestamptz;
alter table public.club_event_signup_people add column if not exists request_id uuid references public.club_event_team_requests(id) on delete set null;
alter table public.club_event_signup_people drop constraint if exists club_event_signup_people_pending_shape;
alter table public.club_event_signup_people add constraint club_event_signup_people_pending_shape check (
  (pending is null or (source <> 'family' and taken_off_at is null and pending in ('add', 'off')))
  and (pending is distinct from 'add' or not coming)
  and (pending is distinct from 'off' or coming)
  and (request_id is null or source <> 'family')
);
create index if not exists club_event_signup_people_request_idx on public.club_event_signup_people (request_id) where request_id is not null;
comment on column public.club_event_signup_people.pending is
  'A team list''s DRAFT (mig 638): ''add'' = ticked since the send, not on the list or the bill until Send the changes (coming false; the club never reads it); ''off'' = a sent name unticked, which asks the club when the changes go (coming stays true). Null otherwise.';
comment on column public.club_event_signup_people.request_id is
  'A team list (mig 638): the take-off request this name was last part of. Asked = that request is open and the name is still coming. After a yes the name is off (taken_off_at); after a no it stays.';
comment on column public.club_event_signup_people.asked_off_at is 'A team list (mig 638): when this name joined an open take-off request ("Asked to take off, {day}").';

-- ─── 4 · The bill's versions ────────────────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_payments add column if not exists team_version int;
alter table public.club_event_payments add column if not exists team_reissued_on date;
alter table public.club_event_payments drop constraint if exists club_event_payments_team_version_shape;
alter table public.club_event_payments add constraint club_event_payments_team_version_shape
  check ((team_version is null and team_reissued_on is null) or (team_name is not null and team_version >= 1));
comment on column public.club_event_payments.team_version is
  'A team''s bill (mig 638): the version in force. The row''s counts, prices, total and tax are THAT version''s; earlier ones are in club_event_team_bill_versions. A credit note lowers a version without replacing it.';
comment on column public.club_event_payments.team_reissued_on is 'A team''s bill (mig 638): the day the version in force was issued (null for version 1, issued the day the bill was made). The tax point for what it added.';

create table if not exists public.club_event_team_bill_versions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  payment_id uuid not null references public.club_event_payments(id) on delete cascade,
  version int not null check (version >= 1),
  issued_on date not null,
  change text not null check (change in ('first', 'add', 'lower')),
  adult_count int not null check (adult_count between 0 and 400),
  child_count int not null check (child_count between 0 and 400),
  adult_cents int not null check (adult_cents >= 0),
  child_cents int not null check (child_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  tax_cents int not null check (tax_cents >= 0 and tax_cents <= total_cents),
  added_adults int not null default 0 check (added_adults between 0 and 400),
  added_children int not null default 0 check (added_children between 0 and 400),
  off_adults int not null default 0 check (off_adults between 0 and 400),
  off_children int not null default 0 check (off_children between 0 and 400),
  by_name text check (by_name is null or char_length(btrim(by_name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (payment_id, version)
);
alter table public.club_event_team_bill_versions enable row level security;
revoke all on public.club_event_team_bill_versions from anon, authenticated;
grant select, insert, update, delete on public.club_event_team_bill_versions to service_role;
create index if not exists club_event_team_bill_versions_org_id_idx on public.club_event_team_bill_versions (org_id);
comment on table public.club_event_team_bill_versions is
  'Every version of a team''s bill (mig 638; /accounting M2: a reissued bill is a whole tax invoice that replaces the one before; earlier versions stay on file). Version 1 is the bill as sent. Counts and money, never names. Written only by functions and the insert trigger.';

-- Version 1 of every team bill already made.
insert into public.club_event_team_bill_versions (org_id, payment_id, version, issued_on, change, adult_count, child_count,
  adult_cents, child_cents, total_cents, tax_cents, by_name)
select m.org_id, m.id, 1, (m.created_at at time zone 'America/Toronto')::date, 'first', m.adult_count, m.child_count,
       m.adult_cents, m.child_cents, m.total_cents, m.tax_cents, m.team_billed_by_name
  from public.club_event_payments m
 where m.team_name is not null
on conflict (payment_id, version) do nothing;
update public.club_event_payments set team_version = 1 where team_name is not null and team_version is null;

-- ─── 5 · Pay lines ──────────────────────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_event_team_bill_pays (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  payment_id uuid not null references public.club_event_payments(id) on delete cascade,
  amount_cents int not null check (amount_cents > 0),
  sent_at timestamptz,
  sent_on date,
  sent_method text check (sent_method is null or sent_method in ('etransfer', 'cash', 'cheque', 'other')),
  sent_reference text check (sent_reference is null or char_length(sent_reference) between 1 and 60),
  sent_by uuid references auth.users(id) on delete set null,
  sent_by_name text check (sent_by_name is null or char_length(btrim(sent_by_name)) between 1 and 120),
  received_mark_id uuid references public.club_event_payment_marks(id) on delete set null,
  received_on date,
  received_method text check (received_method is null or received_method in ('etransfer', 'cash', 'cheque', 'other')),
  received_reference text,
  received_by_name text,
  back_cents int not null default 0,
  carried_by_program_year_id uuid references public.rep_program_years(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint club_event_team_bill_pays_sent_whole check ((sent_at is null) = (sent_on is null)
    and (sent_at is not null or (sent_method is null and sent_reference is null and sent_by is null and sent_by_name is null))),
  constraint club_event_team_bill_pays_received_whole check ((received_on is null) = (received_method is null)
    and (received_on is not null or (received_mark_id is null and received_reference is null and received_by_name is null))),
  constraint club_event_team_bill_pays_moved check (sent_at is not null or received_on is not null),
  constraint club_event_team_bill_pays_back check (back_cents >= 0 and back_cents <= amount_cents and (back_cents = 0 or received_on is not null))
);
create index if not exists club_event_team_bill_pays_payment_idx on public.club_event_team_bill_pays (payment_id, created_at);
create index if not exists club_event_team_bill_pays_carried_idx on public.club_event_team_bill_pays (carried_by_program_year_id) where carried_by_program_year_id is not null;
create index if not exists club_event_team_bill_pays_mark_idx on public.club_event_team_bill_pays (received_mark_id) where received_mark_id is not null;
alter table public.club_event_team_bill_pays enable row level security;
revoke all on public.club_event_team_bill_pays from anon, authenticated;
grant select, insert, update, delete on public.club_event_team_bill_pays to service_role;
create index if not exists club_event_team_bill_pays_org_id_idx on public.club_event_team_bill_pays (org_id);
comment on table public.club_event_team_bill_pays is
  'A team''s bill paid in presses (mig 638; ask 76): one row per amount that left the team. The team''s We''ve sent it writes sent_*; the club''s Confirm received writes received_* (one confirm may receive several sent rows, or write a row of its own when nobody said sent). back_cents: what the club gave back on it by hand (a take-off said yes to after paying). carried_by_program_year_id: the season running when the money left the team (mig 318''s rule, S3C-11), stamped at the insert. Each row is a visible payment line of the bill, never a hidden installment. Written only by functions.';
comment on column public.club_event_team_bill_pays.back_cents is
  'Given back by hand on this line (a team refund marked given, mig 638): the coach''s figures read it as credited off the payment, so Cash on hand and the register agree (lib/club-event-team-bill-server.ts).';

-- Move what 629 and 633 kept on the bill into pay lines.
insert into public.club_event_team_bill_pays (org_id, payment_id, amount_cents, sent_at, sent_on, sent_method, sent_reference,
  sent_by, sent_by_name, received_mark_id, received_on, received_method, received_reference, received_by_name, carried_by_program_year_id)
select m.org_id, m.id, m.total_cents, m.team_sent_at, m.team_sent_on, m.team_sent_method, m.team_sent_reference, m.team_sent_by,
       m.team_sent_by_name,
       k.id, case when m.state = 'paid' then m.paid_on end,
       case when m.state = 'paid' then case when m.paid_method in ('etransfer', 'cash', 'cheque', 'other') then m.paid_method else 'other' end end,
       case when m.state = 'paid' then k.reference end, case when m.state = 'paid' then k.by_name end,
       coalesce(m.team_carried_by_program_year_id, m.team_program_year_id)
  from public.club_event_payments m
  left join lateral (select x.* from public.club_event_payment_marks x
                      where x.payment_id = m.id and x.act = 'received'
                        and not exists (select 1 from public.club_event_payment_marks u where u.undoes_mark_id = x.id)
                      order by x.at desc limit 1) k on m.state = 'paid'
 where m.team_name is not null and m.total_cents > 0 and (m.team_sent_at is not null or m.state = 'paid')
   and not exists (select 1 from public.club_event_team_bill_pays p where p.payment_id = m.id);

comment on column public.club_event_payments.team_sent_at is 'RETIRED by mig 638 (always null): a team''s We''ve sent it is a row of club_event_team_bill_pays. Dropped by a later migration.';
comment on column public.club_event_payments.team_carried_by_program_year_id is 'RETIRED by mig 638 (always null): the season carrying a payment is club_event_team_bill_pays.carried_by_program_year_id, per line. Dropped by a later migration.';

-- ─── 6 · A team's credit note ───────────────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_credit_notes alter column refund_id drop not null;
alter table public.club_event_credit_notes add column if not exists team_version int;
alter table public.club_event_credit_notes add column if not exists team_off_adults int not null default 0;
alter table public.club_event_credit_notes add column if not exists team_off_children int not null default 0;
alter table public.club_event_credit_notes add column if not exists team_left_cents int;
alter table public.club_event_credit_notes drop constraint if exists club_event_credit_notes_team_shape;
alter table public.club_event_credit_notes add constraint club_event_credit_notes_team_shape check (
  (refund_id is not null and team_version is null and team_left_cents is null and team_off_adults = 0 and team_off_children = 0)
  or (refund_id is null and team_version >= 1 and team_left_cents >= 0 and team_off_adults >= 0 and team_off_children >= 0)
);
comment on column public.club_event_credit_notes.team_version is
  'A team''s credit note (mig 638): the bill version it reduces. A team''s note is issued when the bill is LOWERED (a yes, or the club''s Remove a name), paid or not (/accounting point 4), so it stands without a refund (refund_id null).';
comment on column public.club_event_credit_notes.team_left_cents is 'A team''s credit note (mig 638): left to pay on the bill after it.';

-- ─── 7 · A team's refund by hand ────────────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_refunds drop constraint if exists club_event_refunds_reason_check;
alter table public.club_event_refunds add constraint club_event_refunds_reason_check
  check (reason in ('late_payment', 'cancel', 'take_off', 'stripe_dashboard', 'withdraw', 'team_take_off'));
alter table public.club_event_refunds drop constraint if exists club_event_refunds_shape;
alter table public.club_event_refunds add constraint club_event_refunds_shape check (
  ((reason <> all (array['late_payment', 'stripe_dashboard'])) or (online_payment_id is not null))
  and (((rail is null) = (online_payment_id is null)) or (reason = 'late_payment'))
  and ((reason = 'late_payment') or ((fee_returned_cents is null) and (stripe_fee_refund_id is null) and (fee_return_error is null)))
  and ((reason = any (array['stripe_dashboard', 'withdraw', 'team_take_off'])) or whole)
  and ((reason <> 'withdraw') or (not whole))
  and ((reason = 'late_payment') or ((amount_cents = (tickets_cents + fee_back_cents)) and (tax_back_cents = (tickets_tax_cents + fee_tax_cents))))
  and ((status <> 'by_hand') or (by_hand_at is not null))
  and ((status <> 'void') or (voided_at is not null))
  and ((by_hand_method is null) = (marked_at is null))
  and ((marked_at is null) or (marked_by_name is not null))
  and ((status <> 'waiting') or ((reason = 'cancel') and (rail = 'bank_debit')))
  -- ▶ 638: a team's refund is by hand only (a team bill has no rail), part, and never a fee.
  and ((reason <> 'team_take_off') or (rail is null and online_payment_id is null and not whole and fee_back_cents = 0
                                       and status in ('by_hand', 'succeeded', 'void')))
);
alter table public.club_event_refunds add column if not exists team_entry_id uuid references public.accounting_entries(id) on delete set null;
comment on column public.club_event_refunds.team_entry_id is
  'A team''s refund (mig 638): the ONE line IN on the team''s book when the club marked it given (the refunded amount, the bill''s budget word, no tax split: /accounting S2).';

-- ─── 5 · The seasons, per pay line (633's triggers, moved) ──────────────────────────────────────────────────────────────

-- The bill's season stamp at the insert stays (633); the payment's carrying season moves to the pay line.
create or replace function public.club_event_team_bill_seasons() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.team_name is null or new.rep_team_id is null then return new; end if;
  -- ▶ 638: every team bill starts at version 1.
  new.team_version := coalesce(new.team_version, 1);
  perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || new.rep_team_id::text, 0));
  if new.team_program_year_id is null then new.team_program_year_id := rep_team_live_season(new.rep_team_id); end if;
  return new;
end $$;
revoke execute on function public.club_event_team_bill_seasons() from public, anon, authenticated;
drop trigger if exists club_event_team_bill_seasons on public.club_event_payments;
create trigger club_event_team_bill_seasons before insert on public.club_event_payments
  for each row execute function public.club_event_team_bill_seasons();

-- Retire the old columns (kept null until a later migration drops them). Only now: 633's trigger, replaced just above, put the
-- carrying season back on a paid bill when it was nulled (/review).
update public.club_event_payments set team_sent_at = null, team_sent_on = null, team_sent_method = null, team_sent_reference = null,
       team_sent_by = null, team_sent_by_name = null, team_carried_by_program_year_id = null
 where team_name is not null and (team_sent_at is not null or team_carried_by_program_year_id is not null);

-- Version 1, written beside every new team bill.
create or replace function public.club_event_team_bill_first_version() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.team_name is not null then
    insert into club_event_team_bill_versions (org_id, payment_id, version, issued_on, change, adult_count, child_count,
      adult_cents, child_cents, total_cents, tax_cents, by_name)
    values (new.org_id, new.id, 1, (now() at time zone 'America/Toronto')::date, 'first', new.adult_count, new.child_count,
      new.adult_cents, new.child_cents, new.total_cents, new.tax_cents, new.team_billed_by_name)
    on conflict (payment_id, version) do nothing;
  end if;
  return null;
end $$;
revoke execute on function public.club_event_team_bill_first_version() from public, anon, authenticated;
drop trigger if exists club_event_team_bill_first_version on public.club_event_payments;
create trigger club_event_team_bill_first_version after insert on public.club_event_payments
  for each row execute function public.club_event_team_bill_first_version();

-- A pay line is money that left the team: the season running NOW carries it (mig 318's lock, the same key, shared).
create or replace function public.club_event_team_bill_pay_season() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_team uuid;
begin
  select m.rep_team_id into v_team from club_event_payments m where m.id = new.payment_id;
  if v_team is not null and new.carried_by_program_year_id is null then
    perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || v_team::text, 0));
    new.carried_by_program_year_id := rep_team_live_season(v_team);
  end if;
  return new;
end $$;
revoke execute on function public.club_event_team_bill_pay_season() from public, anon, authenticated;
drop trigger if exists club_event_team_bill_pay_season on public.club_event_team_bill_pays;
create trigger club_event_team_bill_pay_season before insert on public.club_event_team_bill_pays
  for each row execute function public.club_event_team_bill_pay_season();

create or replace function public.club_event_team_bills_wait_for_a_season() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status in ('draft', 'active') and (tg_op = 'INSERT' or old.status not in ('draft', 'active')) then
    perform pg_advisory_xact_lock(hashtextextended('club_team_seasons:' || new.team_id::text, 0));
    -- ▶ 638: the pay lines that waited for a season to run (633 stamped the bill's own column).
    update club_event_team_bill_pays p set carried_by_program_year_id = new.id
      from club_event_payments m
     where m.id = p.payment_id and m.rep_team_id = new.team_id and m.team_name is not null and p.carried_by_program_year_id is null;
    update club_event_payments set team_program_year_id = new.id
     where rep_team_id = new.team_id and team_name is not null and team_program_year_id is null;
  end if;
  return null;
end $$;
revoke execute on function public.club_event_team_bills_wait_for_a_season() from public, anon, authenticated;

-- ─── 8 · The money of one team bill (the one place the rules are worked) ───────────────────────────────────────────────

create or replace function public.club_event_team_bill_tax(p_m public.club_event_payments, p_cents int) returns int
language sql immutable set search_path = public, pg_temp as $$
  select case when p_m.tax_class = 'taxable' and coalesce(p_cents, 0) > 0 then club_event_tax_inside(p_cents, p_m.tax_rate_bp) else 0 end
$$;
revoke all on function public.club_event_team_bill_tax(public.club_event_payments, int) from public, anon, authenticated;

-- total: the version in force. credited: its live credit notes. owed = total − credited. covered: every pay line less what was
-- given back on it. paid: the received part of that. waiting: sent, not yet received. back_open: refunds by hand not yet given.
-- uncovered: what is left to send = owed − (covered − back_open), never below 0.
create or replace function public.club_event_team_bill_money(p_payment uuid)
returns table(total int, credited int, owed int, covered int, paid int, waiting int, back_open int, uncovered int)
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype;
begin
  select * into v_m from club_event_payments m where m.id = p_payment;
  total := coalesce(v_m.total_cents, 0);
  select coalesce(sum(n.amount_cents), 0)::int into credited from club_event_credit_notes n
   where n.payment_id = p_payment and n.refund_id is null and n.team_version = v_m.team_version and n.cancelled_at is null;
  owed := greatest(total - credited, 0);
  select coalesce(sum(p.amount_cents - p.back_cents), 0)::int,
         coalesce(sum(p.amount_cents - p.back_cents) filter (where p.received_on is not null), 0)::int,
         coalesce(sum(p.amount_cents) filter (where p.received_on is null), 0)::int
    into covered, paid, waiting from club_event_team_bill_pays p where p.payment_id = p_payment;
  select coalesce(sum(r.amount_cents), 0)::int into back_open from club_event_refunds r
   where r.payment_id = p_payment and r.reason = 'team_take_off' and r.status = 'by_hand';
  uncovered := greatest(owed - (covered - back_open), 0);
  return next;
end $$;
revoke all on function public.club_event_team_bill_money(uuid) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_money(uuid) to service_role;

-- The bill's state follows its money: 'paid' once nothing is left to send, nothing waits and the club holds something; else
-- 'held' (a version 2 on a paid bill reopens it; an Undo too). Never 'ended' here: a bill is never ended to change it
-- (mig 633's season rule).
create or replace function public.club_event_team_bill_settle(p_payment uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v record; v_on date; v_how text;
begin
  select * into v from club_event_team_bill_money(p_payment);
  if v.uncovered = 0 and v.waiting = 0 and v.paid - v.back_open > 0 then
    select p.received_on, p.received_method into v_on, v_how from club_event_team_bill_pays p
     where p.payment_id = p_payment and p.received_on is not null order by p.received_on desc, p.created_at desc limit 1;
    update club_event_payments set state = 'paid', paid_on = v_on, paid_method = v_how, updated_at = now()
     where id = p_payment and (state <> 'paid' or paid_on is distinct from v_on or paid_method is distinct from v_how);
  else
    update club_event_payments set state = 'held', paid_on = null, paid_method = null, updated_at = now()
     where id = p_payment and state = 'paid';
  end if;
end $$;
revoke all on function public.club_event_team_bill_settle(uuid) from public, anon, authenticated;

-- Anything the club holds above what is owed goes on Refund by hand (rulings 56, 78; /accounting S1). The caller holds the
-- payment's row lock. Returns the refund, or null.
create or replace function public.club_event_team_bill_excess(p_payment uuid, p_actor uuid, p_actor_name text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype; v record; v_kept int; v_over int; v_tax int; v_id uuid;
begin
  select * into v_m from club_event_payments m where m.id = p_payment;
  select * into v from club_event_team_bill_money(p_payment);
  v_kept := v.paid - v.back_open;
  v_over := v_kept - v.owed;
  if v_over <= 0 then return null; end if;
  v_tax := greatest(0, least(v_over, club_event_team_bill_tax(v_m, v_kept) - club_event_team_bill_tax(v_m, v_kept - v_over)));
  insert into club_event_refunds (org_id, payment_id, reason, amount_cents, status, whole, tickets_cents, tickets_tax_cents,
    tax_back_cents, fee_back_cents, fee_tax_cents, by_hand_at, started_by, started_by_name)
  values (v_m.org_id, v_m.id, 'team_take_off', v_over, 'by_hand', false, v_over, v_tax, v_tax, 0, 0, now(), p_actor,
    nullif(left(btrim(coalesce(p_actor_name, '')), 120), ''))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.club_event_team_bill_excess(uuid, uuid, text) from public, anon, authenticated;

-- Lower the bill (a yes, or the club's Remove a name). The caller holds the payment's row lock. A taxable bill gets a credit
-- note (T(owed before) − T(owed after)); an exempt or unregistered one is reissued as the next version, lower (ask 81).
create or replace function public.club_event_team_bill_lower(p_payment uuid, p_adults int, p_children int, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype; v record; v_amt int; v_after int; v_tax int; v_seq int; v_number text; v_note uuid;
  v_today date := (now() at time zone 'America/Toronto')::date; v_version int; v_refund uuid; v_refund_cents int := 0;
  v_a int; v_c int;
begin
  select * into v_m from club_event_payments m where m.id = p_payment;
  select * into v from club_event_team_bill_money(p_payment);
  v_amt := least(v.owed, greatest(coalesce(p_adults, 0), 0) * v_m.adult_cents + greatest(coalesce(p_children, 0), 0) * v_m.child_cents);
  if v_amt <= 0 then return jsonb_build_object('amountCents', 0); end if;
  v_after := v.owed - v_amt;
  if v_m.tax_class = 'taxable' then
    v_tax := greatest(0, least(v_amt, club_event_team_bill_tax(v_m, v.owed) - club_event_team_bill_tax(v_m, v_after)));
    select coalesce(max(n.seq), 0) + 1 into v_seq from club_event_credit_notes n where n.payment_id = v_m.id;
    v_number := v_m.ref || '-C' || v_seq;
    insert into club_event_credit_notes (org_id, payment_id, refund_id, seq, number, issued_on, seller_name, tax_number, payer_name,
      ref, event_name, event_starts_on, paid_on, amount_cents, tax_cents, fee_cents, fee_tax_cents, tax_name, tax_rate_bp,
      stands_paid_cents, team_version, team_off_adults, team_off_children, team_left_cents)
    values (v_m.org_id, v_m.id, null, v_seq, v_number, v_today, v_m.seller_name, v_m.tax_number, v_m.team_name,
      v_m.ref, v_m.event_name, v_m.event_starts_on, null, v_amt, v_tax, 0, 0, v_m.tax_name, v_m.tax_rate_bp,
      -- What stands paid after it is never above the lowered bill: anything above goes back on Refund by hand, just below (/review).
      least(greatest(v.paid - v.back_open, 0), v_after), v_m.team_version, greatest(coalesce(p_adults, 0), 0), greatest(coalesce(p_children, 0), 0),
      greatest(v_after - greatest(v.paid - v.back_open, 0), 0))
    returning id into v_note;
  else
    v_version := v_m.team_version + 1;
    v_a := greatest(v_m.adult_count - greatest(coalesce(p_adults, 0), 0), 0);
    v_c := greatest(v_m.child_count - greatest(coalesce(p_children, 0), 0), 0);
    insert into club_event_team_bill_versions (org_id, payment_id, version, issued_on, change, adult_count, child_count,
      adult_cents, child_cents, total_cents, tax_cents, off_adults, off_children, by_name)
    values (v_m.org_id, v_m.id, v_version, v_today, 'lower', v_a, v_c, v_m.adult_cents, v_m.child_cents, v_after, 0,
      greatest(coalesce(p_adults, 0), 0), greatest(coalesce(p_children, 0), 0), nullif(left(btrim(coalesce(p_actor_name, '')), 120), ''));
    update club_event_payments set adult_count = v_a, child_count = v_c, total_cents = v_after, tax_cents = 0,
           team_version = v_version, team_reissued_on = v_today, updated_at = now()
     where id = v_m.id;
  end if;
  v_refund := club_event_team_bill_excess(v_m.id, p_actor, p_actor_name);
  if v_refund is not null then select r.amount_cents into v_refund_cents from club_event_refunds r where r.id = v_refund; end if;
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('amountCents', v_amt, 'taxCents', coalesce(v_tax, 0), 'creditNoteId', v_note, 'creditNote', v_number,
    'version', v_version, 'refundId', v_refund, 'refundCents', v_refund_cents, 'owedCents', v_after);
end $$;
revoke all on function public.club_event_team_bill_lower(uuid, int, int, uuid, text) from public, anon, authenticated;

-- Make a team's bill (628/629's first-send insert, now shared with an add to a list whose first send came to $0: ask 77).
-- The caller holds the event and list locks. Returns the payment id, or null when the list comes to $0.
create or replace function public.club_event_team_bill_make(p_event public.club_events, p_s public.club_event_signups,
  p_team uuid, p_team_name text, p_by_name text, p_bill jsonb, p_adults int, p_children int, p_check_page boolean)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_ua int; v_uc int; v_total int; v_reg boolean := false; v_from date; v_number text; v_class text; v_bp int; v_tax_name text;
  v_tax int := 0; v_policy text; v_seller text; v_own text; v_id uuid;
begin
  -- A free event writes no bill, but what the page showed is still checked below (a price that went Free since is refused).
  v_ua := case when p_event.price_kind = 'one' then p_event.price_cents else p_event.price_adult_cents end;
  v_uc := case when p_event.price_kind = 'one' then p_event.price_cents else p_event.price_child_cents end;
  v_total := case when p_event.price_kind = 'free' then 0 else p_adults * coalesce(v_ua, 0) + p_children * coalesce(v_uc, 0) end;
  if v_total > 0 then
    select r.policy into v_policy from club_refund_policies r where r.org_id = p_event.org_id;
    if v_policy is not null and coalesce((p_bill->>'useEventWords')::boolean, false) then
      select w.words into v_own from club_refund_source_words w where w.org_id = p_event.org_id and w.source = 'event';
      v_policy := coalesce(v_own, v_policy);
    end if;
    select s.gst_hst_registered, s.gst_hst_registered_from, s.gst_hst_number into v_reg, v_from, v_number
      from club_sponsorship_settings s where s.org_id = p_event.org_id;
    v_reg := coalesce(v_reg, false) and v_from is not null and v_from <= v_today;
    v_class := case when not v_reg then 'none' when p_event.tax_class = 'taxable' then 'taxable' else 'exempt' end;
    if v_class = 'taxable' then
      v_bp := nullif(p_bill->>'taxRateBp', '')::int;
      v_tax_name := p_bill->>'taxName';
      if v_bp is null or v_bp < 1 or coalesce(v_tax_name, '') not in ('GST', 'HST') then
        raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'tax';
      end if;
      v_tax := club_event_tax_inside(v_total, v_bp);
    end if;
    if v_policy is null then raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'policy'; end if;
    if nullif(btrim(p_event.how_to_pay), '') is null then
      raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'how_to_pay';
    end if;
    if p_check_page and p_bill ? 'expectPolicy'
       and btrim(coalesce(p_bill->>'expectPolicy', ''), E' \t\r\n') is distinct from btrim(v_policy, E' \t\r\n') then
      raise exception using errcode = 'ES015', message = 'club_event_refund_words_changed';
    end if;
    select o.name into v_seller from organizations o where o.id = p_event.org_id;
  end if;
  if p_check_page and p_bill ? 'expectTotal' and (nullif(p_bill->>'expectTotal', '')::int is distinct from v_total
                                                   or coalesce(nullif(p_bill->>'expectTax', '')::int, 0) <> v_tax) then
    raise exception using errcode = 'ES014', message = 'club_event_price_changed';
  end if;
  if v_total <= 0 then return null; end if;
  insert into club_event_payments (org_id, event_id, signup_id, event_name, event_starts_on, ref, contact_name, contact_email,
    price_kind, adult_count, child_count, adult_cents, child_cents, total_cents,
    tax_class, tax_name, tax_rate_bp, tax_cents, tax_number, seller_name, refund_policy, refund_fixed_line, how_to_pay, held_until,
    rep_team_id, team_name, due_on, team_billed_by_name)
  values (p_event.org_id, p_event.id, p_s.id, p_event.name, p_event.starts_on, p_s.ref, null, null,
    p_event.price_kind, p_adults, p_children, v_ua, v_uc, v_total,
    v_class, v_tax_name, v_bp, v_tax, case when v_class = 'none' then null else v_number end, v_seller, v_policy,
    nullif(left(btrim(coalesce(p_bill->>'fixedLine', '')), 400), ''), btrim(p_event.how_to_pay), timestamptz '2999-12-31 00:00:00+00',
    p_team, btrim(p_team_name), coalesce(p_event.teams_pay_by, p_event.signup_closes_on, p_event.starts_on),
    nullif(left(btrim(coalesce(p_by_name, '')), 120), ''))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.club_event_team_bill_make(public.club_events, public.club_event_signups, uuid, text, text, jsonb, int, int, boolean) from public, anon, authenticated;

-- ─── 8 · Changing a sent list on a priced event (the draft, Send the changes, the whole request) ───────────────────────

-- The caller (club_event_team_list_set) holds the event, the list and the bill locks and has checked the event takes lists.
create or replace function public.club_event_team_list_change(
  p_event public.club_events, p_s public.club_event_signups, p_bill_id uuid, p_team uuid, p_team_name text, p_act text,
  p_people jsonb, p_answers jsonb, p_by uuid, p_by_name text, p_head boolean, p_bill jsonb
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_p jsonb; v_key text; v_row public.club_event_signup_people%rowtype; v_keys text[] := '{}'; v_pos int;
  v_form uuid; v_req uuid; v_open uuid;
  v_add_a int; v_add_c int; v_off int; v_left int; v_mine int;
  v_ua int; v_uc int; v_a int; v_c int; v_total int; v_tax int; v_version int; v_today date := (now() at time zone 'America/Toronto')::date;
  v_noted_a int; v_noted_c int; v_made uuid;
begin
  if p_bill_id is not null then select * into v_m from club_event_payments m where m.id = p_bill_id; end if;
  select r.id into v_open from club_event_team_requests r where r.signup_id = p_s.id and r.state = 'open';

  -- Two people editing at once: the window sends back the draft stamp it read (tab 6, "Someone changed this list").
  if p_bill ? 'expectDraft' and nullif(p_bill->>'expectDraft', '')::timestamptz is distinct from p_s.team_draft_at then
    raise exception using errcode = 'ES072', message = 'club_event_team_list_crossed';
  end if;

  if p_act in ('send', 'not_coming') and not coalesce(p_head, false) then
    raise exception using errcode = 'ES066', message = 'club_event_team_list_head_coach';
  end if;
  -- A second head coach's window that still thinks the list is unsent (tab 6, "{name} sent this list a moment ago").
  if p_act = 'send' and p_bill ? 'expectSent' and not coalesce((p_bill->>'expectSent')::boolean, false) then
    raise exception using errcode = 'ES073', message = 'club_event_team_list_just_sent', detail = coalesce(p_s.sent_by_name, '');
  end if;

  if p_act = 'not_coming' then
    if v_m.id is null then
      -- No bill (a list that came to $0): as an unbilled list, at once.
      delete from club_event_signup_people where signup_id = p_s.id and taken_off_at is null;
      update club_event_signups set state = 'not_coming', ended_at = now(), team_name = btrim(p_team_name),
             team_changed_at = now(), team_changed_by_name = nullif(left(btrim(p_by_name), 120), ''), updated_at = now()
       where id = p_s.id;
      return p_s.id;
    end if;
    -- A billed list: one request for everyone (tab 1, "A yes cancels the bill"). The draft's adds go; the names stay until the club answers.
    delete from club_event_signup_people where signup_id = p_s.id and pending = 'add';
    if v_open is null then
      insert into club_event_team_requests (org_id, event_id, signup_id, payment_id, whole, asked_by, asked_by_name)
      values (p_s.org_id, p_s.event_id, p_s.id, v_m.id, true, p_by, coalesce(nullif(left(btrim(p_by_name), 120), ''), 'A head coach'))
      returning id into v_open;
    else
      update club_event_team_requests set whole = true where id = v_open;
    end if;
    update club_event_signup_people set pending = null, request_id = v_open, asked_off_at = coalesce(case when request_id = v_open then asked_off_at end, now())
     where signup_id = p_s.id and coming and taken_off_at is null;
    update club_event_signups set team_changed_at = now(), team_changed_by_name = nullif(left(btrim(p_by_name), 120), ''),
           team_draft_at = now(), updated_at = now()
     where id = p_s.id;
    return p_s.id;
  end if;

  -- ── The draft, from the ticks on screen (a save, and the send before it goes) ──
  select coalesce(max(position), 0) into v_pos from club_event_signup_people where signup_id = p_s.id;
  for v_p in select x from jsonb_array_elements(coalesce(p_people, '[]'::jsonb)) x loop
    v_key := v_p->>'key';
    if v_key is null then continue; end if;
    v_keys := v_keys || v_key;
    select * into v_row from club_event_signup_people where signup_id = p_s.id and list_key = v_key;
    if not found then
      v_pos := v_pos + 1;
      if v_pos > 400 then raise exception using errcode = 'ES064', message = 'club_event_team_list_too_long'; end if;
      insert into club_event_signup_people (org_id, event_id, signup_id, first_name, last_name, is_child, coming, position,
        source, roster_player_id, staff_user_id, list_key, pending)
      values (p_s.org_id, p_s.event_id, p_s.id, btrim(v_p->>'first'), btrim(v_p->>'last'), coalesce((v_p->>'child')::boolean, false),
        false, v_pos, v_p->>'source', nullif(v_p->>'playerId', '')::uuid, nullif(v_p->>'staffUserId', '')::uuid, v_key, 'add');
    elsif v_row.taken_off_at is not null then
      continue; -- a name the club took off stays off (call 5)
    elsif v_row.pending = 'add' then
      update club_event_signup_people set first_name = btrim(v_p->>'first'), last_name = btrim(v_p->>'last'),
             is_child = coalesce((v_p->>'child')::boolean, false), updated_at = now() where id = v_row.id;
    elsif v_row.pending = 'off' then
      update club_event_signup_people set pending = null, updated_at = now() where id = v_row.id; -- ticked again: cancels it
    elsif v_open is not null and v_row.request_id = v_open then
      -- Ruling 79: ticking an asked name takes it out of the request (a head coach's; nothing about the bill changes).
      if coalesce(p_head, false) then
        update club_event_signup_people set request_id = null, asked_off_at = null, updated_at = now() where id = v_row.id;
      end if;
    end if;
  end loop;
  -- Unticked: a new name goes; a sent name becomes "Taking off asks the club"; an asked name stays asked.
  delete from club_event_signup_people where signup_id = p_s.id and pending = 'add' and not (list_key = any (v_keys));
  update club_event_signup_people set pending = 'off', updated_at = now()
   where signup_id = p_s.id and coming and taken_off_at is null and pending is null and not (list_key = any (v_keys))
     and (v_open is null or request_id is distinct from v_open);
  -- A request every name was taken out of is taken back.
  if v_open is not null and not exists (select 1 from club_event_signup_people where request_id = v_open and coming and taken_off_at is null) then
    update club_event_team_requests set state = 'taken_back' where id = v_open;
    v_open := null;
  end if;
  if (select count(*) from club_event_signup_people where signup_id = p_s.id and (coming or pending = 'add')) > 150 then
    raise exception using errcode = 'ES064', message = 'club_event_team_list_too_long';
  end if;

  -- The answers: written again for everyone on the list or in the draft.
  delete from club_form_answers a using club_event_signup_people p
   where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.signup_id = p_s.id;
  select f.id into v_form from club_forms f where f.owner_table = 'club_events' and f.owner_id = p_s.event_id;
  if v_form is not null and p_answers is not null and jsonb_typeof(p_answers) = 'object' then
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id, value_choice_ids)
    select p_s.org_id, v_form, q.key::uuid, null, 'club_event_signup_people', p.id, array(select jsonb_array_elements_text(q.value))
      from club_event_signup_people p
      cross join lateral jsonb_each(coalesce(p_answers->p.list_key, '{}'::jsonb)) q
     where p.signup_id = p_s.id and (p.coming or p.pending = 'add') and jsonb_typeof(q.value) = 'array' and jsonb_array_length(q.value) > 0
       and exists (select 1 from club_form_questions fq where fq.id = q.key::uuid and fq.form_id = v_form);
  end if;

  if p_act = 'save' then
    update club_event_signups set team_draft_at = now(), updated_at = now() where id = p_s.id;
    return p_s.id;
  end if;

  -- ── Send the changes (a head coach) ──
  select count(*) filter (where not is_child), count(*) filter (where is_child) into v_add_a, v_add_c
    from club_event_signup_people where signup_id = p_s.id and pending = 'add';
  select count(*) into v_off from club_event_signup_people where signup_id = p_s.id and pending = 'off';
  if v_add_a + v_add_c + v_off = 0 then
    raise exception using errcode = 'ES062', message = 'club_event_team_list_empty';
  end if;
  if p_bill ? 'expectWhen' and p_bill->>'expectWhen' is distinct from club_event_when_stamp(p_event) then
    raise exception using errcode = 'ES016', message = 'club_event_moved';
  end if;
  if v_add_a + v_add_c > 0 and p_event.signup_spots is not null then
    select count(*)::int into v_mine from club_event_signup_people where signup_id = p_s.id and coming;
    v_left := p_event.signup_spots - club_event_people_coming(p_event.id);
    if v_add_a + v_add_c > v_left then
      raise exception using errcode = 'ES063', message = 'club_event_full', detail = greatest(v_left, 0)::text;
    end if;
  end if;

  if v_add_a + v_add_c > 0 then
    if v_m.id is not null then
      -- The adds are billed at the bill's own prices: a price the club moved since refuses them (one bill, one price a kind).
      v_ua := case when p_event.price_kind = 'one' then p_event.price_cents else p_event.price_adult_cents end;
      v_uc := case when p_event.price_kind = 'one' then p_event.price_cents else p_event.price_child_cents end;
      if p_event.price_kind is distinct from v_m.price_kind or v_ua is distinct from v_m.adult_cents or v_uc is distinct from v_m.child_cents then
        raise exception using errcode = 'ES069', message = 'club_event_team_price_moved';
      end if;
      -- Version n+1: the version in force less what its credit notes took off, plus the adds (/accounting M2: a whole invoice).
      select coalesce(sum(n.team_off_adults), 0), coalesce(sum(n.team_off_children), 0) into v_noted_a, v_noted_c
        from club_event_credit_notes n where n.payment_id = v_m.id and n.refund_id is null and n.team_version = v_m.team_version and n.cancelled_at is null;
      v_a := greatest(v_m.adult_count - v_noted_a, 0) + v_add_a;
      v_c := greatest(v_m.child_count - v_noted_c, 0) + v_add_c;
      v_total := v_a * v_m.adult_cents + v_c * v_m.child_cents;
      v_tax := club_event_team_bill_tax(v_m, v_total);
      if p_bill ? 'expectTotal' and (nullif(p_bill->>'expectTotal', '')::int is distinct from v_total
                                     or coalesce(nullif(p_bill->>'expectTax', '')::int, 0) <> v_tax) then
        raise exception using errcode = 'ES014', message = 'club_event_price_changed';
      end if;
      v_version := v_m.team_version + 1;
      insert into club_event_team_bill_versions (org_id, payment_id, version, issued_on, change, adult_count, child_count,
        adult_cents, child_cents, total_cents, tax_cents, added_adults, added_children, by_name)
      values (v_m.org_id, v_m.id, v_version, v_today, 'add', v_a, v_c, v_m.adult_cents, v_m.child_cents, v_total, v_tax,
        v_add_a, v_add_c, nullif(left(btrim(p_by_name), 120), ''));
      -- The due day stays (ask 73, M2).
      update club_event_payments set adult_count = v_a, child_count = v_c, total_cents = v_total, tax_cents = v_tax,
             team_version = v_version, team_reissued_on = v_today, updated_at = now()
       where id = v_m.id;
      perform club_event_team_bill_settle(v_m.id);
    else
      -- Ask 77: a list whose first send came to $0 is billed by an add that costs (version 1, due on Teams pay by).
      select count(*) filter (where not is_child), count(*) filter (where is_child) into v_a, v_c
        from club_event_signup_people where signup_id = p_s.id and (coming or pending = 'add');
      v_made := club_event_team_bill_make(p_event, p_s, p_team, p_team_name, p_by_name, p_bill, v_a, v_c, true);
    end if;
    update club_event_signup_people set pending = null, coming = true, updated_at = now() where signup_id = p_s.id and pending = 'add';
  end if;

  if v_off > 0 then
    if v_m.id is not null then
      -- Ruling 56, 79: take-offs ask the club; one open request per list, more join it.
      if v_open is null then
        insert into club_event_team_requests (org_id, event_id, signup_id, payment_id, asked_by, asked_by_name)
        values (p_s.org_id, p_s.event_id, p_s.id, v_m.id, p_by, coalesce(nullif(left(btrim(p_by_name), 120), ''), 'A head coach'))
        returning id into v_open;
      end if;
      update club_event_signup_people set pending = null, request_id = v_open, asked_off_at = now(), updated_at = now()
       where signup_id = p_s.id and pending = 'off';
      -- Everyone asked off: the request is for the whole list ("A yes cancels the bill").
      if not exists (select 1 from club_event_signup_people where signup_id = p_s.id and coming and taken_off_at is null
                      and request_id is distinct from v_open) then
        update club_event_team_requests set whole = true where id = v_open;
      end if;
    else
      -- No bill: nothing to ask; they come off at once.
      delete from club_form_answers a using club_event_signup_people p
       where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.signup_id = p_s.id and p.pending = 'off';
      delete from club_event_signup_people where signup_id = p_s.id and pending = 'off';
    end if;
  end if;
  update club_event_signups set team_changed_at = now(), team_changed_by_name = nullif(left(btrim(p_by_name), 120), ''),
         team_draft_at = now(), updated_at = now()
   where id = p_s.id;
  return p_s.id;
end $$;
revoke all on function public.club_event_team_list_change(public.club_events, public.club_event_signups, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) from public, anon, authenticated;

-- The one locked write of a team's list (629's, re-created): a sent list on a priced event changes through the function above;
-- the first send makes the bill through club_event_team_bill_make. Otherwise 629's body, unchanged.
create or replace function public.club_event_team_list_set(
  p_org uuid, p_event uuid, p_team uuid, p_team_name text, p_act text, p_people jsonb, p_answers jsonb,
  p_by uuid, p_by_name text, p_head boolean, p_bill jsonb default null
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype;
  v_bill uuid;
  v_n int := jsonb_array_length(coalesce(p_people, '[]'::jsonb));
  v_p jsonb; v_pos int := 0; v_person uuid; v_left int; v_mine int; v_ref text;
  v_form uuid;
  v_adults int; v_children int;
begin
  if p_act not in ('save', 'send', 'not_coming') then raise exception 'club_event_team_list_set: act'; end if;
  if v_n > 150 then raise exception using errcode = 'ES064', message = 'club_event_team_list_too_long'; end if;

  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found or not v_event.signups_on or v_event.who_signs_up = 'family' or v_event.cancelled_at is not null
     or now() >= club_event_signups_close_at(v_event)
     or not exists (select 1 from club_event_listings l where l.event_id = p_event and l.scope = 'rep'
                     and (l.rep_team_id is null or l.rep_team_id = p_team))
     or not exists (select 1 from rep_teams t where t.id = p_team and t.org_id = p_org) then
    raise exception using errcode = 'ES061', message = 'club_event_team_lists_closed';
  end if;

  select * into v_s from club_event_signups s where s.event_id = p_event and s.kind = 'team' and s.rep_team_id = p_team for update;
  if not found then
    loop
      v_ref := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      exit when not exists (select 1 from club_event_signups s where s.event_id = p_event and s.ref = v_ref)
            and not exists (select 1 from club_event_payments m where m.org_id = p_org and m.ref = v_ref);
    end loop;
    insert into club_event_signups (org_id, event_id, ref, kind, rep_team_id, team_name, state)
    values (p_org, p_event, v_ref, 'team', p_team, btrim(p_team_name), 'saved')
    returning * into v_s;
  end if;
  select m.id into v_bill from club_event_payments m where m.signup_id = v_s.id and m.team_name is not null for update;

  -- ▶ 638: a sent list on a priced event changes as a draft and Send the changes (any staff saves; a head coach sends).
  if v_s.state = 'coming' and (v_bill is not null or v_s.team_priced) then
    return club_event_team_list_change(v_event, v_s, v_bill, p_team, p_team_name, p_act, p_people, p_answers, p_by, p_by_name, p_head, p_bill);
  end if;

  if not coalesce(p_head, false) and (p_act <> 'save' or v_s.state in ('coming', 'not_coming')) then
    raise exception using errcode = 'ES066', message = 'club_event_team_list_head_coach';
  end if;
  -- A list whose whole request was said yes to keeps its bill (credited) and isn't sent again.
  if v_bill is not null then
    raise exception using errcode = 'ES067', message = 'club_event_team_list_billed';
  end if;

  if p_act = 'not_coming' then
    delete from club_event_signup_people where signup_id = v_s.id and taken_off_at is null;
    update club_event_signups set state = 'not_coming', ended_at = now(), team_name = btrim(p_team_name),
           sent_at = coalesce(sent_at, now()), sent_by = p_by, sent_by_name = btrim(p_by_name), contact_name = btrim(p_by_name),
           updated_at = now()
     where id = v_s.id;
    return v_s.id;
  end if;

  if v_n = 0 and (p_act = 'send' or v_s.state = 'coming') then
    raise exception using errcode = 'ES062', message = 'club_event_team_list_empty';
  end if;

  if p_act = 'send' and v_s.state <> 'coming' and p_bill ? 'expectWhen'
     and p_bill->>'expectWhen' is distinct from club_event_when_stamp(v_event) then
    raise exception using errcode = 'ES016', message = 'club_event_moved';
  end if;

  update club_event_signup_people set position = position + 200 where signup_id = v_s.id and position <= 200;
  for v_p in select x from jsonb_array_elements(coalesce(p_people, '[]'::jsonb)) x loop
    v_pos := v_pos + 1;
    insert into club_event_signup_people (org_id, event_id, signup_id, first_name, last_name, is_child, coming, position,
                                          source, roster_player_id, staff_user_id, list_key, taken_off_at)
    values (p_org, p_event, v_s.id, btrim(v_p->>'first'), btrim(v_p->>'last'), coalesce((v_p->>'child')::boolean, false), true, v_pos,
            v_p->>'source', nullif(v_p->>'playerId', '')::uuid, nullif(v_p->>'staffUserId', '')::uuid, v_p->>'key', null)
    on conflict (signup_id, list_key) where list_key is not null do update
       set first_name = excluded.first_name, last_name = excluded.last_name, is_child = excluded.is_child, coming = true,
           position = excluded.position, source = excluded.source, roster_player_id = excluded.roster_player_id,
           staff_user_id = excluded.staff_user_id, updated_at = now()
     where club_event_signup_people.taken_off_at is null;
  end loop;
  delete from club_event_signup_people where signup_id = v_s.id and position > 200 and taken_off_at is null;
  for v_person in select id from club_event_signup_people where signup_id = v_s.id and position > 200 order by position loop
    v_pos := v_pos + 1;
    update club_event_signup_people set position = v_pos where id = v_person;
  end loop;

  delete from club_form_answers a using club_event_signup_people p
   where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.signup_id = v_s.id;
  select f.id into v_form from club_forms f where f.owner_table = 'club_events' and f.owner_id = p_event;
  if v_form is not null and p_answers is not null and jsonb_typeof(p_answers) = 'object' then
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id, value_choice_ids)
    select p_org, v_form, q.key::uuid, null, 'club_event_signup_people', p.id,
           array(select jsonb_array_elements_text(q.value))
      from club_event_signup_people p
      cross join lateral jsonb_each(coalesce(p_answers->p.list_key, '{}'::jsonb)) q
     where p.signup_id = v_s.id and p.coming and jsonb_typeof(q.value) = 'array' and jsonb_array_length(q.value) > 0
       and exists (select 1 from club_form_questions fq where fq.id = q.key::uuid and fq.form_id = v_form);
  end if;

  if p_act = 'send' or v_s.state = 'coming' then
    if v_event.signup_spots is not null then
      select count(*)::int into v_mine from club_event_signup_people where signup_id = v_s.id and coming;
      v_left := v_event.signup_spots - (club_event_people_coming(p_event) - case when v_s.state = 'coming' then v_mine else 0 end);
      if v_mine > v_left then
        raise exception using errcode = 'ES063', message = 'club_event_full', detail = greatest(v_left, 0)::text;
      end if;
    end if;

    if p_act = 'send' and v_s.state <> 'coming' then
      select count(*) filter (where not is_child), count(*) filter (where is_child)
        into v_adults, v_children from club_event_signup_people where signup_id = v_s.id and coming;
      update club_event_signups set state = 'coming', ended_at = null, team_name = btrim(p_team_name),
             sent_at = coalesce(sent_at, now()), sent_by = coalesce(p_by, sent_by),
             sent_by_name = coalesce(nullif(btrim(p_by_name), ''), sent_by_name),
             contact_name = coalesce(nullif(btrim(p_by_name), ''), contact_name), updated_at = now(),
             -- ▶ 638: a list sent on a priced event changes through Send the changes from now on (ruling 50: a free one stays free).
             team_priced = v_event.price_kind <> 'free'
       where id = v_s.id;
      select * into v_s from club_event_signups s where s.id = v_s.id;
      -- 628/629: a priced event bills the team on the head coach's FIRST send, in the same lock (the page's figures checked).
      perform club_event_team_bill_make(v_event, v_s, p_team, p_team_name, p_by_name, p_bill, v_adults, v_children, true);
    else
      update club_event_signups set state = 'coming', ended_at = null, team_name = btrim(p_team_name), updated_at = now()
       where id = v_s.id;
    end if;
  else
    update club_event_signups set state = 'saved', ended_at = null, team_name = btrim(p_team_name), updated_at = now()
     where id = v_s.id;
  end if;
  return v_s.id;
end $$;
revoke all on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) to service_role;

-- ─── 8 · We've sent it and Take it back, per pay line (633's, re-created) ───────────────────────────────────────────────
-- Answers {ok} or {ok:false, code}: not_found, received (nothing left, nothing waits), sent (nothing left to send, some waits),
-- moved (the amount on screen is not what is left to send). Each press covers everything not yet covered (ask 76).

drop function if exists public.club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text);
create or replace function public.club_event_team_bill_sent(p_org uuid, p_payment uuid, p_team uuid, p_on date, p_method text,
  p_reference text, p_by uuid, p_by_name text, p_expect int default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype; v record;
begin
  if p_on is null then raise exception 'club_event_team_bill_sent: day'; end if;
  perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || p_team::text, 0));
  select * into v_m from club_event_payments m
   where m.id = p_payment and m.org_id = p_org and m.rep_team_id = p_team and m.team_name is not null for update;
  if not found or v_m.state not in ('held', 'paid') then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  select * into v from club_event_team_bill_money(v_m.id);
  if v.uncovered <= 0 then
    return jsonb_build_object('ok', false, 'code', case when v.waiting > 0 then 'sent' else 'received' end);
  end if;
  if p_expect is not null and p_expect <> v.uncovered then return jsonb_build_object('ok', false, 'code', 'moved'); end if;
  insert into club_event_team_bill_pays (org_id, payment_id, amount_cents, sent_at, sent_on, sent_method, sent_reference, sent_by, sent_by_name)
  values (v_m.org_id, v_m.id, v.uncovered, now(), p_on, p_method, nullif(btrim(p_reference), ''), p_by, nullif(left(btrim(p_by_name), 120), ''));
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('ok', true, 'amountCents', v.uncovered);
end $$;
revoke all on function public.club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text, int) to service_role;

drop function if exists public.club_event_team_bill_take_back(uuid, uuid, uuid);
create or replace function public.club_event_team_bill_take_back(p_org uuid, p_payment uuid, p_team uuid, p_pay uuid default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype; v_pay uuid;
begin
  select * into v_m from club_event_payments m
   where m.id = p_payment and m.org_id = p_org and m.rep_team_id = p_team and m.team_name is not null for update;
  if not found or v_m.state not in ('held', 'paid') then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  select p.id into v_pay from club_event_team_bill_pays p
   where p.payment_id = v_m.id and p.received_on is null and (p_pay is null or p.id = p_pay)
   order by p.created_at desc limit 1;
  if v_pay is null then
    return jsonb_build_object('ok', false, 'code', case when v_m.state = 'paid' then 'received' else 'unsent' end);
  end if;
  delete from club_event_team_bill_pays where id = v_pay;
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_event_team_bill_take_back(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_take_back(uuid, uuid, uuid, uuid) to service_role;

-- ─── 8 · Confirm received and Undo, for a team's bill ──────────────────────────────────────────────────────────────────
-- One press covers what the team said it sent (every waiting line), or, when nothing waits, everything left (ask 76). p_expect
-- is the amount the window showed: a second press on the same money (Who's coming and Coming due both offer it, /accounting S7)
-- finds a different amount, or nothing, and writes nothing.

create or replace function public.club_event_team_bill_received(
  p_org uuid, p_payment uuid, p_on date, p_method text, p_reference text, p_actor uuid, p_actor_name text, p_expect int default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype; v_event public.club_events%rowtype; v record;
  v_cover int; v_tax int; v_kept int; v_ledger uuid; v_cat uuid; v_item uuid; v_line text; v_how text;
  v_income uuid; v_taxline uuid; v_teamline uuid; v_mark uuid; v_refund uuid;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org and m.team_name is not null;
  if not found or v_m.event_id is null then raise exception using errcode = 'ES033', message = 'club_event_signup_ended'; end if;
  if v_m.rep_team_id is not null then
    perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || v_m.rep_team_id::text, 0));
  end if;
  select * into v_event from club_events e where e.id = v_m.event_id for update;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if v_m.state = 'ended' then raise exception using errcode = 'ES033', message = 'club_event_signup_ended'; end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES034', message = 'club_event_cancelled'; end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  select * into v from club_event_team_bill_money(v_m.id);
  v_cover := case when v.waiting > 0 then v.waiting else v.uncovered end;
  if v_cover <= 0 then raise exception using errcode = 'ES035', message = 'club_event_already_received'; end if;
  if p_expect is not null and p_expect <> v_cover then
    raise exception using errcode = 'ES070', message = 'club_event_team_bill_moved', detail = v_cover::text;
  end if;
  v_kept := v.paid - v.back_open;
  v_tax := greatest(0, least(v_cover, club_event_team_bill_tax(v_m, v_kept + v_cover) - club_event_team_bill_tax(v_m, v_kept)));

  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_org) w;
  v_ledger := club_general_ledger(p_org);
  v_line := club_event_line_name(v_m) || ', ' || left(v_m.team_name, 120);
  v_how := case p_method when 'etransfer' then 'E-transfer' when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end
           || coalesce(' ' || nullif(btrim(p_reference), ''), '');
  if v_cover - v_tax > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, p_on, v_line, (v_cover - v_tax) / 100.0, 'income', 'posted', 'event_tickets',
      'club_event', v_m.id, p_actor, v_cat, v_item, v_how, 'Reference ' || v_m.ref)
    returning id into v_income;
  end if;
  if v_tax > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, p_on, coalesce(v_m.tax_name, 'GST/HST') || ' on ' || v_line, v_tax / 100.0, 'income', 'posted',
      'gst_hst_collected', 'club_event', v_m.id, p_actor, v_how, 'Reference ' || v_m.ref)
    returning id into v_taxline;
  end if;
  if v_m.rep_team_id is not null then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (club_team_ledger(p_org, v_m.rep_team_id), p_on, club_event_line_name(v_m), v_cover / 100.0, 'expense', 'posted',
      'event_tickets', 'club_event_team_bill', v_m.id, p_actor, v_m.team_budget_category_id, v_m.team_budget_item_id,
      v_how, 'Reference ' || v_m.ref)
    returning id into v_teamline;
  end if;
  insert into club_event_payment_marks(org_id, payment_id, act, received_on, method, reference, amount_cents,
    income_entry_id, tax_entry_id, team_entry_id, by_user, by_name)
  values (p_org, v_m.id, 'received', p_on, p_method, nullif(btrim(p_reference), ''), v_cover,
    v_income, v_taxline, v_teamline, p_actor, left(btrim(p_actor_name), 120))
  returning id into v_mark;
  if v.waiting > 0 then
    update club_event_team_bill_pays set received_mark_id = v_mark, received_on = p_on, received_method = p_method,
           received_reference = nullif(btrim(p_reference), ''), received_by_name = left(btrim(p_actor_name), 120)
     where payment_id = v_m.id and received_on is null;
  else
    insert into club_event_team_bill_pays (org_id, payment_id, amount_cents, received_mark_id, received_on, received_method,
      received_reference, received_by_name)
    values (p_org, v_m.id, v_cover, v_mark, p_on, p_method, nullif(btrim(p_reference), ''), left(btrim(p_actor_name), 120));
  end if;
  -- A take-off said yes to while this money was on its way: the part above the lowered bill goes on Refund by hand now.
  v_refund := club_event_team_bill_excess(v_m.id, p_actor, p_actor_name);
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('payment_id', v_m.id, 'state', (select state from club_event_payments where id = v_m.id),
    'amountCents', v_cover, 'refundId', v_refund);
end $$;
revoke all on function public.club_event_team_bill_received(uuid, uuid, date, text, text, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_received(uuid, uuid, date, text, text, uuid, text, int) to service_role;

-- Undo the latest Confirm received of a team's bill: its three lines are voided (never deleted); the lines it received go back
-- to sent (or away, if nobody said sent). Refused once a refund of this bill was opened (it was worked on that money).
create or replace function public.club_event_team_bill_undo(p_org uuid, p_payment uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype; v_mark public.club_event_payment_marks%rowtype;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org and m.team_name is not null;
  if not found then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  if v_m.rep_team_id is not null then
    perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || v_m.rep_team_id::text, 0));
  end if;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  select * into v_mark from club_event_payment_marks k
   where k.payment_id = p_payment and k.act = 'received'
     and not exists (select 1 from club_event_payment_marks u where u.undoes_mark_id = k.id)
   order by k.at desc limit 1;
  if v_mark.id is null then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  -- A refund begun since this confirm, or money already given back against one of its lines (a refund opened earlier and marked
  -- given later lands on the newest received lines): undoing it would void books the refund's lines still stand on (/review).
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.reason = 'team_take_off' and r.status <> 'void'
              and r.created_at >= v_mark.at)
     or exists (select 1 from club_event_team_bill_pays p where p.received_mark_id = v_mark.id and p.back_cents > 0) then
    raise exception using errcode = 'ES045', message = 'club_event_refund_begun';
  end if;
  update accounting_entries set status = 'void', void_reason = 'Marked received by mistake', voided_by = p_actor,
         voided_at = now(), updated_at = now()
   where id in (v_mark.income_entry_id, v_mark.tax_entry_id, v_mark.team_entry_id) and status <> 'void';
  insert into club_event_payment_marks(org_id, payment_id, act, undoes_mark_id, by_user, by_name)
  values (p_org, p_payment, 'undone', v_mark.id, p_actor, left(btrim(p_actor_name), 120));
  delete from club_event_team_bill_pays where received_mark_id = v_mark.id and sent_at is null and back_cents = 0;
  update club_event_team_bill_pays set received_mark_id = null, received_on = null, received_method = null,
         received_reference = null, received_by_name = null
   where received_mark_id = v_mark.id and back_cents = 0;
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('payment_id', p_payment, 'state', (select state from club_event_payments where id = p_payment));
end $$;
revoke all on function public.club_event_team_bill_undo(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_undo(uuid, uuid, uuid, text) to service_role;

-- The shared Confirm received and Undo (633's and 629's bodies, unchanged for a family) hand a team's bill to the functions above.
create or replace function public.club_event_payment_received(
  p_org uuid, p_payment uuid, p_on date, p_method text, p_reference text, p_actor uuid, p_actor_name text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype;
  v_want int; v_left int;
  v_ledger uuid; v_cat uuid; v_item uuid; v_line text; v_how text;
  v_income uuid; v_taxline uuid; v_again boolean;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  -- ▶ 638: a team's bill is paid in pay lines.
  if found and v_m.team_name is not null then
    return club_event_team_bill_received(p_org, p_payment, p_on, p_method, p_reference, p_actor, p_actor_name, null);
  end if;
  if not found or v_m.event_id is null or v_m.signup_id is null then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  if v_m.rail is not null and not (v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null) then
    raise exception using errcode = 'ES038', message = 'club_event_paid_online';
  end if;
  select * into v_event from club_events e where e.id = v_m.event_id for update;
  select * into v_s from club_event_signups s where s.id = v_m.signup_id for update;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if not found or v_m.event_id is null or v_event.id is null or v_m.signup_id is null or v_s.id is null then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  v_again := v_m.rail is not null and v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null;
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
  if not v_again and (v_m.state = 'released' or v_m.held_until <= now()) then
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
  if v_again then
    update club_event_payments set received_again_at = now(), updated_at = now() where id = v_m.id;
  else
    update club_event_payments set state = 'paid', paid_on = p_on, paid_method = p_method, updated_at = now() where id = v_m.id;
  end if;
  return jsonb_build_object('payment_id', v_m.id, 'state', 'paid');
end $$;
revoke all on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) to service_role;

create or replace function public.club_event_payment_undo(p_org uuid, p_payment uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_mark public.club_event_payment_marks%rowtype;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  if not found then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  -- ▶ 638: a team's bill undoes its latest Confirm received.
  if v_m.team_name is not null then return club_event_team_bill_undo(p_org, p_payment, p_actor, p_actor_name); end if;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if v_m.state <> 'paid' then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  if v_m.rail is not null and v_m.received_again_at is null then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.status <> 'void' and r.reason in ('cancel', 'take_off', 'withdraw', 'stripe_dashboard')) then
    raise exception using errcode = 'ES045', message = 'club_event_refund_begun';
  end if;
  select * into v_mark from club_event_payment_marks k
   where k.payment_id = p_payment and k.act = 'received'
     and not exists (select 1 from club_event_payment_marks u where u.undoes_mark_id = k.id)
   order by k.at desc limit 1;
  update accounting_entries set status = 'void', void_reason = 'Marked received by mistake', voided_by = p_actor,
         voided_at = now(), updated_at = now()
   where id in (v_mark.income_entry_id, v_mark.tax_entry_id, v_mark.team_entry_id) and status <> 'void';
  insert into club_event_payment_marks(org_id, payment_id, act, undoes_mark_id, by_user, by_name)
  values (p_org, p_payment, 'undone', v_mark.id, p_actor, left(btrim(p_actor_name), 120));
  if v_m.rail is not null then
    update club_event_payments set received_again_at = null, updated_at = now() where id = p_payment;
    return jsonb_build_object('payment_id', p_payment, 'state', 'paid');
  end if;
  update club_event_payments set state = 'held', paid_on = null, paid_method = null, release_emailed_at = null, updated_at = now() where id = p_payment;
  return jsonb_build_object('payment_id', p_payment, 'state', 'held');
end $$;
revoke all on function public.club_event_payment_undo(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_undo(uuid, uuid, uuid, text) to service_role;

-- ─── 8 · The club answers a request; the head coach takes one back ────────────────────────────────────────────────────

-- p_expect: what the window said a yes lowers the bill by (a name taken out meanwhile refuses, ES070). Answers what the notice
-- and the window need: who, the money, the note, the refund.
create or replace function public.club_event_team_request_answer(
  p_org uuid, p_request uuid, p_yes boolean, p_actor uuid, p_actor_name text, p_expect int default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_team_requests%rowtype; v_m public.club_event_payments%rowtype; v_a int; v_c int; v_amt int; v_out jsonb := '{}'::jsonb;
  v_team uuid;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_team_request_answer: who'; end if;
  select * into v_r from club_event_team_requests where id = p_request and org_id = p_org;
  if not found then raise exception using errcode = 'ES071', message = 'club_event_team_request_gone'; end if;
  perform 1 from club_events e where e.id = v_r.event_id for update;
  select s.rep_team_id into v_team from club_event_signups s where s.id = v_r.signup_id for update;
  if v_r.payment_id is not null then select * into v_m from club_event_payments m where m.id = v_r.payment_id for update; end if;
  select * into v_r from club_event_team_requests where id = p_request for update;
  if v_r.state <> 'open' or v_m.id is null then raise exception using errcode = 'ES071', message = 'club_event_team_request_gone'; end if;
  select count(*) filter (where not is_child), count(*) filter (where is_child) into v_a, v_c
    from club_event_signup_people where request_id = v_r.id and coming and taken_off_at is null;
  -- Nothing left on it (the names were taken off another way): close it and answer gone. A return, not a raise, so the close
  -- holds and the club's Needs attention clears (/review).
  if v_a + v_c = 0 then
    update club_event_team_requests set state = 'closed' where id = v_r.id;
    return jsonb_build_object('gone', true);
  end if;
  v_amt := v_a * v_m.adult_cents + v_c * v_m.child_cents;
  if p_expect is not null and p_expect <> least(v_amt, (select owed from club_event_team_bill_money(v_m.id))) then
    raise exception using errcode = 'ES070', message = 'club_event_team_bill_moved';
  end if;
  if p_yes then
    v_out := club_event_team_bill_lower(v_m.id, v_a, v_c, p_actor, p_actor_name);
    delete from club_form_answers a using club_event_signup_people p
     where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.request_id = v_r.id and p.coming and p.taken_off_at is null;
    update club_event_signup_people set coming = false, pending = null, taken_off_at = now(), updated_at = now()
     where request_id = v_r.id and coming and taken_off_at is null;
    -- Everyone off: the team isn't coming (the bill stays, credited).
    if not exists (select 1 from club_event_signup_people where signup_id = v_r.signup_id and coming) then
      update club_event_signups set state = 'not_coming', ended_at = now(), updated_at = now() where id = v_r.signup_id;
    end if;
    update club_event_team_requests set state = 'yes', answered_at = now(), answered_by = p_actor,
           answered_by_name = left(btrim(p_actor_name), 120), off_adults = v_a, off_children = v_c,
           lowered_cents = (v_out->>'amountCents')::int, credit_note_id = nullif(v_out->>'creditNoteId', '')::uuid,
           refund_id = nullif(v_out->>'refundId', '')::uuid
     where id = v_r.id;
  else
    update club_event_team_requests set state = 'no', answered_at = now(), answered_by = p_actor,
           answered_by_name = left(btrim(p_actor_name), 120), off_adults = v_a, off_children = v_c
     where id = v_r.id;
    update club_event_signup_people set asked_off_at = null, updated_at = now() where request_id = v_r.id;
  end if;
  return v_out || jsonb_build_object('requestId', v_r.id, 'yes', p_yes, 'teamId', v_team, 'eventId', v_r.event_id,
    'paymentId', v_m.id, 'offAdults', v_a, 'offChildren', v_c, 'loweredCents', v_amt);
end $$;
revoke all on function public.club_event_team_request_answer(uuid, uuid, boolean, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_request_answer(uuid, uuid, boolean, uuid, text, int) to service_role;

-- Take the request back (ruling 79; the route proves a head coach of the team). The names stay on the list and the bill.
create or replace function public.club_event_team_request_take_back(p_org uuid, p_event uuid, p_team uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_s uuid; v_r uuid;
begin
  perform 1 from club_events e where e.id = p_event and e.org_id = p_org for update;
  select s.id into v_s from club_event_signups s where s.event_id = p_event and s.org_id = p_org and s.kind = 'team' and s.rep_team_id = p_team for update;
  select r.id into v_r from club_event_team_requests r where r.signup_id = v_s and r.state = 'open' for update;
  if v_r is null then return jsonb_build_object('ok', false, 'code', 'gone'); end if;
  update club_event_team_requests set state = 'taken_back' where id = v_r;
  update club_event_signup_people set request_id = null, asked_off_at = null, updated_at = now() where request_id = v_r;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_event_team_request_take_back(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_team_request_take_back(uuid, uuid, uuid) to service_role;

-- The club's Remove a name (drawing Session 2 tab 6), locked: on a billed list it lowers the bill as a yes would (ask 78).
create or replace function public.club_event_team_person_off(p_org uuid, p_event uuid, p_signup uuid, p_person uuid,
  p_actor uuid, p_actor_name text, p_expect int default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_team uuid; v_m public.club_event_payments%rowtype; v_p public.club_event_signup_people%rowtype; v_out jsonb := '{}'::jsonb;
  v_amt int;
begin
  perform 1 from club_events e where e.id = p_event and e.org_id = p_org for update;
  select s.rep_team_id into v_team from club_event_signups s
   where s.id = p_signup and s.org_id = p_org and s.event_id = p_event and s.kind = 'team' and s.state = 'coming' for update;
  if not found then return jsonb_build_object('ok', false); end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup and m.team_name is not null for update;
  select * into v_p from club_event_signup_people where id = p_person and signup_id = p_signup and coming and pending is distinct from 'add' for update;
  if not found then return jsonb_build_object('ok', false); end if;
  if v_m.id is not null then
    v_amt := case when v_p.is_child then v_m.child_cents else v_m.adult_cents end;
    if p_expect is not null and p_expect <> least(v_amt, (select owed from club_event_team_bill_money(v_m.id))) then
      raise exception using errcode = 'ES070', message = 'club_event_team_bill_moved';
    end if;
    v_out := club_event_team_bill_lower(v_m.id, case when v_p.is_child then 0 else 1 end, case when v_p.is_child then 1 else 0 end, p_actor, p_actor_name);
  end if;
  update club_event_signup_people set coming = false, pending = null, taken_off_at = now(), updated_at = now() where id = p_person;
  delete from club_form_answers where subject_table = 'club_event_signup_people' and subject_id = p_person;
  -- An open request left with nobody in it closes.
  if v_p.request_id is not null and not exists (select 1 from club_event_signup_people where request_id = v_p.request_id and coming and taken_off_at is null) then
    update club_event_team_requests set state = 'closed' where id = v_p.request_id and state = 'open';
  end if;
  return v_out || jsonb_build_object('ok', true, 'teamId', v_team, 'billed', v_m.id is not null, 'paymentId', v_m.id, 'child', v_p.is_child);
end $$;
revoke all on function public.club_event_team_person_off(uuid, uuid, uuid, uuid, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_person_off(uuid, uuid, uuid, uuid, uuid, text, int) to service_role;

-- ─── 8 · A team's refund marked given (Refund by hand) ─────────────────────────────────────────────────────────────────
-- The club's two lines back by the stored share (its tax worked when the refund opened), ONE line IN on the team's book (the
-- amount, the bill's word, no tax split: /accounting S2), and the money given back on the latest received pay lines (the coach's
-- figures read it there). No credit note here: the team's note was issued when the bill was lowered.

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
    values (club_team_ledger(p_org, v_m.rep_team_id), v_day, 'Refunded · ' || club_event_line_name(v_m), v_r.amount_cents / 100.0,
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
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = v_day, by_hand_method = p_method,
         marked_by = p_actor, marked_by_name = left(btrim(p_actor_name), 120), marked_at = now(),
         tickets_entry_id = v_tickets, tax_entry_id = v_tax, team_entry_id = v_team
   where id = v_r.id;
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('refundId', v_r.id, 'creditNoteId', null);
end $$;
revoke all on function public.club_event_team_refund_marked(uuid, uuid, date, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_team_refund_marked(uuid, uuid, date, text, uuid, text) to service_role;

-- 589's Mark refunded, re-created to hand a team's refund to the function above (a family's reads exactly as before).
create or replace function public.club_event_refund_marked(p_org uuid, p_refund uuid, p_on date, p_method text, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_note uuid; v_how text;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_refund_marked: who'; end if;
  select * into v_r from club_event_refunds where id = p_refund and org_id = p_org;
  if not found then raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand'; end if;
  -- ▶ 638
  if v_r.reason = 'team_take_off' then return club_event_team_refund_marked(p_org, p_refund, p_on, p_method, p_actor, p_actor_name); end if;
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

-- ─── 8 · File it: every standing team line takes the word (633's, re-created) ──────────────────────────────────────────

create or replace function public.club_event_team_bill_file(
  p_org uuid, p_payment uuid, p_team uuid, p_season uuid, p_category uuid, p_item uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
begin
  if (p_item is null) <> (p_category is null) then raise exception 'club_event_team_bill_file: a word and its category go together'; end if;
  select * into v_m from club_event_payments m
   where m.id = p_payment and m.org_id = p_org and m.rep_team_id = p_team and m.team_name is not null
     and m.team_program_year_id = p_season and m.state in ('held', 'paid')
   for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  update club_event_payments set team_budget_category_id = p_category, team_budget_item_id = p_item, updated_at = now()
   where id = v_m.id;
  -- ▶ 638: every standing Confirm received's line and every refund's line IN in the team's book take the word (ask 70).
  update accounting_entries set budget_category_id = p_category, budget_item_id = p_item, updated_at = now()
   where status <> 'void' and id in (
     select k.team_entry_id from club_event_payment_marks k
      where k.payment_id = v_m.id and k.act = 'received' and k.team_entry_id is not null
        and not exists (select 1 from club_event_payment_marks u where u.undoes_mark_id = k.id)
     union all
     select r.team_entry_id from club_event_refunds r where r.payment_id = v_m.id and r.team_entry_id is not null);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_event_team_bill_file(uuid, uuid, uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_file(uuid, uuid, uuid, uuid, uuid, uuid) to service_role;


-- ─── 10 · The club's Needs attention: a team's take-off request waits there (590's two indexes, re-made) ─────────────────
-- The new kind event_team_take_off_request joins the list both partial indexes name (tests/unit/needs-attention-clears-itself.test.ts
-- holds the lists to NEEDS_ATTENTION_KINDS). Otherwise 590's definitions, unchanged.
drop index if exists public.notifications_user_needs_attention_idx;
create index notifications_user_needs_attention_idx
  on public.notifications (user_id, event_type)
  where cleared_at is null
    and event_type in ('assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed', 'card_refund_failed',
                       'card_refund_still_enrolled', 'card_refund_unmatched',
                       'card_refund_whose', 'club_hand_back_asked', 'club_hand_back_unasked',
                       'club_payment_handed_off', 'club_schedule_review', 'club_schedule_trade_offered',
                       'club_schedule_trade_owed',
                       'debit_returned', 'debit_reversed', 'event_team_take_off_request', 'event_withdraw_request',
                       'house_league_withdraw_request', 'online_payment_not_recorded', 'online_payment_over',
                       'payment_failed', 'payments_ending', 'payments_terms_changed', 'payouts_need_attention',
                       'sponsor_refund_to_finish', 'sponsor_refund_twice',
                       'team_coach_payment_reminder', 'team_money_sent',
                       'team_move_requested', 'team_no_show', 'team_request_filed', 'team_request_holding_payout');

drop index if exists public.notifications_org_needs_attention_idx;
create index notifications_org_needs_attention_idx
  on public.notifications (org_id, event_type)
  where cleared_at is null
    and event_type in ('assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed', 'card_refund_failed',
                       'card_refund_still_enrolled', 'card_refund_unmatched',
                       'card_refund_whose', 'club_hand_back_asked', 'club_hand_back_unasked',
                       'club_payment_handed_off', 'club_schedule_review', 'club_schedule_trade_offered',
                       'club_schedule_trade_owed',
                       'debit_returned', 'debit_reversed', 'event_team_take_off_request', 'event_withdraw_request',
                       'house_league_withdraw_request', 'online_payment_not_recorded', 'online_payment_over',
                       'payment_failed', 'payments_ending', 'payments_terms_changed', 'payouts_need_attention',
                       'sponsor_refund_to_finish', 'sponsor_refund_twice',
                       'team_coach_payment_reminder', 'team_money_sent',
                       'team_move_requested', 'team_no_show', 'team_request_filed', 'team_request_holding_payout');

commit;

notify pgrst, 'reload schema';
