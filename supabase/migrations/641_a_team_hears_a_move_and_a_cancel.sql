-- 641_a_team_hears_a_move_and_a_cancel.sql
--
-- Board Ready Stage 5 Part 5 Session 3, part 4: move and cancel when teams are on a club event
-- (docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md "Session 3 part 4"; BOARD_READY_PLAN.md "Part 4 (move and cancel for
-- teams) DRAWN and RULED 2026-12-13", asks 82A to 86A and carried items C1 to C11; drawing BOARD_READY_STAGE5_P5_S3P4_DRAWINGS.html).
--
-- A MOVE (Move this event) now names the teams that sent a list, so the app tells each one (email + bell, no names). Until the event's
-- new day a team whose list was sent before the move may take people off, even after sign-ups close (adding still closes with
-- sign-ups), and the club can't say no to those take-offs (Part 4 Session 4B ruling 2, as a family's withdraw after a move).
-- An event that moves by any door keeps the day it moved from, for the team's schedule row (82A).
--
-- A CANCEL works with team bills (it refused, ES068). Each team list sent ends with the cancel, its open request closes, and its bill
-- is credited for everything still billed: ONE credit note on a taxable bill, the next version at $0.00 on an exempt one (85A).
-- Money the club received goes on Pending refunds (the refund-by-hand list), only what was not already given back. Money a team said
-- it sent but the club hasn't confirmed waits: Confirm received still works on the cancelled bill, and at that confirm the amount
-- goes on Pending refunds (83A, C3); the team may still take it back if it never went. Put it back leaves every team's list ended and
-- its bill cancelled; a head coach sends a list again, and it bills as the next version of the same bill (86A).
--
-- 1. club_event_signups: a team list may now end ('ended'), as a family's does (C1 and the cancel).
-- 2. club_events.moved_from_starts_on / moved_from_start_time / moved_from_all_day / moved_on_at: where an event was, before its
--    latest move by any door (82A).
-- 3. club_event_credit_notes.team_cancel: the note a cancel issued (its words say why).
-- 4. club_event_team_bill_versions.change gains 'cancel' (an exempt bill lowered to $0.00 by a cancel) and 'again' (a bill sent again
--    after Put it back).
-- 5. club_event_team_requests.reminded_at: Part 4's one reminder, 7 days after a move, in Needs attention only.
-- 6. The functions (below), each marked ▶ 641 where it changes.
--
-- Money rules unchanged from 638 (T(x) = the tax inside x, half-up): a cancel's credit note carries T(owed) − T(0) = T(owed).
-- C4 (a give-back lands on the season of the payment it comes off): nothing here clears a season. The pay lines keep
-- carried_by_program_year_id, and the cancel never touches it.
-- C9 (version 1's issue day is Toronto's, not the club's zone): no change. The product has one zone, America/Toronto, for every
-- club (lib/timezone.ts ORG_TIME_ZONE); there is no per-club zone for a document to use.

begin;
set local lock_timeout = '15s';

-- ── 1. A team list may end ────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.club_event_signups drop constraint if exists club_event_signups_team_states;
alter table public.club_event_signups add constraint club_event_signups_team_states
  check (kind = 'family' or state in ('saved', 'coming', 'not_coming', 'ended'));

-- ── 2. Where the event was before its latest move ─────────────────────────────────────────────────────────────────────────
alter table public.club_events add column if not exists moved_from_starts_on date;
alter table public.club_events add column if not exists moved_from_start_time time;
alter table public.club_events add column if not exists moved_from_all_day boolean;
alter table public.club_events add column if not exists moved_on_at timestamptz;

-- ── 3, 4, 5 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.club_event_credit_notes add column if not exists team_cancel boolean not null default false;

alter table public.club_event_team_bill_versions drop constraint if exists club_event_team_bill_versions_change_check;
alter table public.club_event_team_bill_versions add constraint club_event_team_bill_versions_change_check
  check (change in ('first', 'add', 'lower', 'cancel', 'again'));

alter table public.club_event_team_requests add column if not exists reminded_at timestamptz;

-- ── The move a team's list sat through ────────────────────────────────────────────────────────────────────────────────────
-- The latest Move this event after the team sent its list (null: none). A team that sent after the move knew the new day.
create or replace function public.club_event_team_after_move(p_s public.club_event_signups)
returns timestamptz
language sql
stable
set search_path = public, pg_temp
as $$
  select max(mv.moved_at) from club_event_moves mv
   where p_s.kind = 'team' and p_s.sent_at is not null and mv.event_id = p_s.event_id and mv.moved_at > p_s.sent_at
$$;
revoke all on function public.club_event_team_after_move(public.club_event_signups) from public, anon, authenticated;
grant execute on function public.club_event_team_after_move(public.club_event_signups) to service_role;

-- ── The move guard keeps where the event was (82A) ────────────────────────────────────────────────────────────────────────
create or replace function public.club_events_move_guard()
returns trigger
language plpgsql
security definer  -- as 592 made it: it reads club_event_priced_standing (service_role only) whoever writes the row
set search_path = public, pg_temp
as $function$
declare v_n int;
begin
  -- ▶ 641: by any door, the day and start the event moved from (the team's schedule row reads "Moved from …").
  if (new.starts_on, new.all_day, new.start_time) is distinct from (old.starts_on, old.all_day, old.start_time) then
    new.moved_from_starts_on := old.starts_on;
    new.moved_from_start_time := old.start_time;
    new.moved_from_all_day := old.all_day;
    new.moved_on_at := now();
  end if;
  if coalesce(current_setting('flhq.club_event_move', true), '') = 'on' then return new; end if;  -- club_event_move()
  -- An organization being deleted sets its venues' events to no venue on the way out.
  if not exists (select 1 from organizations o where o.id = old.org_id) then return new; end if;
  if new.end_time is distinct from old.end_time then new.end_time_changed_at := now(); end if;
  if (new.starts_on, new.ends_on, new.all_day, new.start_time, new.org_venue_id, new.location, new.location_address)
     is not distinct from (old.starts_on, old.ends_on, old.all_day, old.start_time, old.org_venue_id, old.location, old.location_address) then
    return new;
  end if;
  v_n := club_event_priced_standing(old.id);
  if v_n > 0 then
    raise exception using errcode = 'ES051', message = 'club_event_moves_through_its_door', detail = v_n::text;
  end if;
  return new;
end $function$;

-- ── Move this event names the teams ───────────────────────────────────────────────────────────────────────────────────────
create or replace function public.club_event_move(p_org uuid, p_event uuid, p_starts_on date, p_ends_on date, p_all_day boolean,
  p_start_time time without time zone, p_end_time time without time zone, p_venue uuid, p_actor uuid, p_actor_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_e public.club_events%rowtype; v_today date := (now() at time zone 'America/Toronto')::date; v_move uuid;
  v_name text := left(btrim(coalesce(p_actor_name, '')), 120); v_loc text; v_addr text; v_signups jsonb; v_new public.club_events%rowtype;
  v_cut uuid[] := '{}'; v_teams jsonb;
begin
  if char_length(v_name) = 0 then raise exception 'club_event_move: who'; end if;
  select * into v_e from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES052', message = 'gone'; end if;
  if v_e.cancelled_at is not null then raise exception using errcode = 'ES052', message = 'cancelled'; end if;
  if now() >= club_event_family_until(v_e) then raise exception using errcode = 'ES052', message = 'started'; end if;
  if p_starts_on is null or p_starts_on < v_today then raise exception using errcode = 'ES052', message = 'day_past'; end if;
  -- the venue: the club's own, active (or the one the event already holds)
  select left(v.name, 200), left(v.address, 300) into v_loc, v_addr from org_venues v
   where v.id = p_venue and v.org_id = p_org and (v.is_active or v.id = v_e.org_venue_id);
  if not found then raise exception using errcode = 'ES052', message = 'venue_gone'; end if;
  if p_venue = v_e.org_venue_id then v_loc := v_e.location; v_addr := v_e.location_address; end if;
  -- the end time alone is not a move (/legal S9): it edits in the window
  if (p_starts_on, coalesce(p_ends_on, p_starts_on), p_all_day, p_start_time, p_venue)
     is not distinct from (v_e.starts_on, v_e.ends_on, v_e.all_day, v_e.start_time, v_e.org_venue_id) then
    raise exception using errcode = 'ES052', message = 'nothing';
  end if;
  if club_event_priced_standing(v_e.id) = 0 then raise exception using errcode = 'ES052', message = 'no_one'; end if;

  -- ▶ 594 (/review 2026-12-03, concurrency): the move is stamped with the clock NOW that the event lock is held, not the transaction's
  -- start (see club_event_payments_paid_at below): a landing that started a few milliseconds earlier but waited for this lock must
  -- read as paid AFTER the move, or its family is in neither the move email nor its copy email's "Before you paid" paragraph.
  insert into club_event_moves(org_id, event_id, moved_at, moved_by, moved_by_name,
    from_starts_on, from_ends_on, from_all_day, from_start_time, from_end_time, from_venue_id, from_location, from_location_address,
    to_starts_on, to_ends_on, to_all_day, to_start_time, to_end_time, to_venue_id, to_location, to_location_address)
  values (p_org, v_e.id, clock_timestamp(), p_actor, v_name,
    v_e.starts_on, v_e.ends_on, v_e.all_day, v_e.start_time, v_e.end_time, v_e.org_venue_id, v_e.location, v_e.location_address,
    p_starts_on, coalesce(p_ends_on, p_starts_on), p_all_day, case when p_all_day then null else p_start_time end,
    case when p_all_day then null else p_end_time end, p_venue, v_loc, v_addr)
  returning id into v_move;

  perform set_config('flhq.club_event_move', 'on', true);
  update club_events set starts_on = p_starts_on, ends_on = coalesce(p_ends_on, p_starts_on), all_day = p_all_day,
         start_time = case when p_all_day then null else p_start_time end, end_time = case when p_all_day then null else p_end_time end,
         org_venue_id = p_venue, location = v_loc, location_address = v_addr, updated_at = now()
   where id = v_e.id;
  perform set_config('flhq.club_event_move', 'off', true);

  -- ▶ 594 (Part 4 Session 5, gap 2): a spot still held BY HAND never outlasts the event's new start. Moved earlier, a hold that ran
  -- past the new closing moment ends there (never before now: the next release run lets it go). Moved later: unchanged. A card or
  -- bank hold keeps its own 36 minutes: cutting it would make a family still on Stripe's page pay "late" and be refunded in full
  -- (/accounting 2026-12-03 SHOULD 1). The ids cut are returned, so their move email can say so (/legal 2026-12-03 owner call 2).
  -- ▶ 641: a team's bill is never a hold that ends (it is held until 2999), so it is never cut.
  select * into v_new from club_events e where e.id = v_e.id;
  select coalesce(array_agg(m.id), '{}') into v_cut from club_event_payments m
   where m.event_id = v_e.id and m.state = 'held' and m.rail is null and m.team_name is null
     and m.held_until > now() and m.held_until > club_event_signups_close_at(v_new);
  update club_event_payments m set held_until = greatest(least(m.held_until, club_event_signups_close_at(v_new)), now()), updated_at = now()
   where m.id = any(v_cut);

  -- /legal M2: the money paid (or clearing) before the move is owed back on request, with no Say no.
  -- ▶ 594 gap 3 (owner 2026-12-03, /legal + /accounting): so is the money of a family still on Stripe's page (a held record with a
  -- rail). It made its press at the old day and is not in the move email; its record is marked moved now, so if it pays, its request
  -- is the moved kind (no Say no, the fee share comes back) and the fixed line it paid under is kept. This statement must never SET
  -- state: the paid_at trigger fires on `update of state` and would clear a held record's moved_at (592).
  -- ▶ 641: families only. A team's take-offs after a move are read from the move and the day its list was sent
  -- (club_event_team_after_move), not from this stamp, which an undone confirm would clear.
  update club_event_payments m set moved_at = now(), updated_at = now()
   where m.event_id = v_e.id and m.team_name is null and (m.state in ('paid', 'clearing') or (m.state = 'held' and m.rail is not null))
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- ▶ amended (/accounting Session 2 re-check, MUST-FIX 1): every held record takes the new day now, so its receipt and notes print
  -- the day the event is on. A by-hand hold pays knowing it (ordinary kind); a card or bank hold is marked moved above.
  -- ▶ 641: a team's bill, held or paid, takes the new day too: it is one document the team keeps reading until the event.
  update club_event_payments m set event_starts_on = p_starts_on, updated_at = now()
   where m.event_id = v_e.id and (m.state = 'held' or (m.team_name is not null and m.state = 'paid'))
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- /legal M2.2: a request open at the press becomes the moved kind at that moment.
  update club_event_withdraw_requests q set kind = 'moved'
   where q.state = 'open' and q.kind = 'ordinary'
     and q.payment_id in (select m.id from club_event_payments m where m.event_id = v_e.id and m.moved_at is not null);

  -- ▶ 641: the sign-ups the app emails are FAMILIES (a team list has no email address: F1). Teams are returned on their own.
  select coalesce(jsonb_agg(jsonb_build_object('signupId', s.id, 'paymentId', m.id, 'kind',
           case when m.id is null then 'free'
                when m.state = 'held' then 'held'
                when m.state = 'clearing' then 'clearing'
                when m.reversed_at is not null and m.received_again_at is null then 'taken_back'
                else 'paid' end,
           'cutTo', case when m.id = any(v_cut) then m.held_until end) order by s.created_at), '[]'::jsonb)
    into v_signups
    from club_event_signups s
    left join club_event_payments m on m.signup_id = s.id
   where s.event_id = v_e.id and s.state = 'coming' and s.kind = 'family'
     and (m.id is null or m.state in ('held', 'clearing', 'paid'))
     and not (m.rail is not null and m.state = 'held');
  -- ▶ 641 (ruling 56): every team that SENT a list (it is coming), billed or not; the app tells its head coaches and money people.
  select coalesce(jsonb_agg(jsonb_build_object('signupId', s.id, 'teamId', s.rep_team_id, 'teamName', s.team_name,
           'paymentId', m.id,
           'requestId', (select r.id from club_event_team_requests r where r.signup_id = s.id and r.state = 'open'))
           order by s.team_name, s.id), '[]'::jsonb)
    into v_teams
    from club_event_signups s
    left join club_event_payments m on m.signup_id = s.id and m.team_name is not null
   where s.event_id = v_e.id and s.kind = 'team' and s.state = 'coming';
  return jsonb_build_object('moveId', v_move, 'signups', v_signups, 'teams', v_teams);
end $function$;

-- ── A team bill lowered by a cancel says so (85A) ─────────────────────────────────────────────────────────────────────────
drop function if exists public.club_event_team_bill_lower(uuid, int, int, uuid, text);
create or replace function public.club_event_team_bill_lower(p_payment uuid, p_adults int, p_children int, p_actor uuid,
  p_actor_name text, p_cancel boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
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
      stands_paid_cents, team_version, team_off_adults, team_off_children, team_left_cents, team_cancel)
    values (v_m.org_id, v_m.id, null, v_seq, v_number, v_today, v_m.seller_name, v_m.tax_number, v_m.team_name,
      v_m.ref, v_m.event_name, v_m.event_starts_on, null, v_amt, v_tax, 0, 0, v_m.tax_name, v_m.tax_rate_bp,
      -- What stands paid after it is never above the lowered bill: anything above goes back on Refund by hand, just below (/review).
      least(greatest(v.paid - v.back_open, 0), v_after), v_m.team_version, greatest(coalesce(p_adults, 0), 0), greatest(coalesce(p_children, 0), 0),
      greatest(v_after - greatest(v.paid - v.back_open, 0), 0), coalesce(p_cancel, false))
    returning id into v_note;
  else
    v_version := v_m.team_version + 1;
    v_a := greatest(v_m.adult_count - greatest(coalesce(p_adults, 0), 0), 0);
    v_c := greatest(v_m.child_count - greatest(coalesce(p_children, 0), 0), 0);
    insert into club_event_team_bill_versions (org_id, payment_id, version, issued_on, change, adult_count, child_count,
      adult_cents, child_cents, total_cents, tax_cents, off_adults, off_children, by_name)
    values (v_m.org_id, v_m.id, v_version, v_today, case when coalesce(p_cancel, false) then 'cancel' else 'lower' end, v_a, v_c,
      v_m.adult_cents, v_m.child_cents, v_after, 0,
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
end $function$;
revoke all on function public.club_event_team_bill_lower(uuid, int, int, uuid, text, boolean) from public, anon, authenticated;

-- ── A cancelled bill stays cancelled ──────────────────────────────────────────────────────────────────────────────────────
create or replace function public.club_event_team_bill_settle(p_payment uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v record; v_on date; v_how text;
begin
  select * into v from club_event_team_bill_money(p_payment);
  -- ▶ 641: a bill the cancel ended keeps its end; its money is read from the pay lines and the refunds.
  if v.uncovered = 0 and v.waiting = 0 and v.paid - v.back_open > 0 then
    select p.received_on, p.received_method into v_on, v_how from club_event_team_bill_pays p
     where p.payment_id = p_payment and p.received_on is not null order by p.received_on desc, p.created_at desc limit 1;
    update club_event_payments set state = 'paid', paid_on = v_on, paid_method = v_how, updated_at = now()
     where id = p_payment and state <> 'ended' and (state <> 'paid' or paid_on is distinct from v_on or paid_method is distinct from v_how);
  else
    update club_event_payments set state = 'held', paid_on = null, paid_method = null, updated_at = now()
     where id = p_payment and state = 'paid';
  end if;
end $function$;
revoke all on function public.club_event_team_bill_settle(uuid) from public, anon, authenticated;

-- ── The cancel's own step for one team list ───────────────────────────────────────────────────────────────────────────────
-- Ends the list, closes its open request, credits the bill for everything still billed (one note, or the $0.00 version) and puts what
-- the club kept on Pending refunds. Returns what the team's email and the club's notice say.
create or replace function public.club_event_team_cancel(p_s public.club_event_signups, p_actor uuid, p_actor_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_m public.club_event_payments%rowtype; v record; v_req uuid; v_low jsonb := '{}'::jsonb; v_a int; v_c int;
  v_back int := 0; v_given int := 0; v_paid int := 0; v_billed int := 0; v_kind text := 'none'; v_people int;
  -- /accounting S3_4 MUST: a list sent with no bill (a free event, or a $0 list) never reads the money record, so its figures start at 0.
  v_waiting int := 0; v_covered int := 0;
begin
  update club_event_team_requests set state = 'closed' where signup_id = p_s.id and state = 'open' returning id into v_req;
  select count(*)::int into v_people from club_event_signup_people where signup_id = p_s.id and coming;
  select * into v_m from club_event_payments m where m.signup_id = p_s.id and m.team_name is not null for update;
  if found and v_m.state <> 'ended' then
    select * into v from club_event_team_bill_money(v_m.id);
    v_billed := v.owed;
    if v.owed > 0 then
      -- The people still billed on this version: its counts less what its credit notes took off.
      select greatest(v_m.adult_count - coalesce(sum(n.team_off_adults), 0), 0)::int,
             greatest(v_m.child_count - coalesce(sum(n.team_off_children), 0), 0)::int
        into v_a, v_c
        from club_event_credit_notes n
       where n.payment_id = v_m.id and n.refund_id is null and n.team_version = v_m.team_version and n.cancelled_at is null;
      v_low := club_event_team_bill_lower(v_m.id, v_a, v_c, p_actor, p_actor_name, true);
    else
      perform club_event_team_bill_excess(v_m.id, p_actor, p_actor_name);
    end if;
    select * into v from club_event_team_bill_money(v_m.id);
    v_waiting := coalesce(v.waiting, 0); v_covered := coalesce(v.covered, 0);
    update club_event_payments set state = 'ended', ended_at = now(), ended_by = 'club', paid_on = null, paid_method = null,
           updated_at = now()
     where id = v_m.id;
    select coalesce(sum(r.amount_cents) filter (where r.status = 'by_hand'), 0)::int,
           coalesce(sum(r.amount_cents) filter (where r.status = 'succeeded'), 0)::int
      into v_back, v_given
      from club_event_refunds r where r.payment_id = v_m.id and r.reason = 'team_take_off';
    select coalesce(sum(p.amount_cents) filter (where p.received_on is not null), 0)::int into v_paid
      from club_event_team_bill_pays p where p.payment_id = v_m.id;
    v_kind := case when v_waiting > 0 then 'waiting' when v_back > 0 then 'refund' else 'unpaid' end;
  else
    v_m := null;
  end if;
  update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = p_s.id;
  return jsonb_build_object('signupId', p_s.id, 'teamId', p_s.rep_team_id, 'teamName', p_s.team_name, 'paymentId', v_m.id,
    'kind', v_kind, 'people', v_people, 'billedCents', v_billed, 'creditedCents', coalesce((v_low->>'amountCents')::int, 0),
    'creditNote', v_low->>'creditNote', 'creditNoteId', v_low->>'creditNoteId', 'version', v_low->>'version',
    'paidCents', v_paid, 'givenBeforeCents', v_given, 'backCents', v_back, 'waitingCents', v_waiting,
    'unsentCents', greatest(coalesce(v_billed, 0) - v_covered, 0), 'requestClosed', v_req is not null);
end $function$;
revoke all on function public.club_event_team_cancel(public.club_event_signups, uuid, text) from public, anon, authenticated;

-- ── Cancel an event that teams were billed for (F2) ───────────────────────────────────────────────────────────────────────
create or replace function public.club_event_paid_cancel(p_org uuid, p_event uuid, p_actor uuid, p_actor_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_event public.club_events%rowtype; v_s record; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_out jsonb := '[]'::jsonb; v_kind text; v_left record; v_t public.club_event_signups%rowtype; v_teams jsonb := '[]'::jsonb;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_paid_cancel: who'; end if;
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_gone'; end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES043', message = 'club_event_already_cancelled'; end if;
  -- ▶ 641: every team list sent ends here, with its bill credited (633's ES068 refusal is gone).
  for v_t in select * from club_event_signups s where s.event_id = p_event and s.kind = 'team' and s.state = 'coming'
              order by s.created_at, s.id for update loop
    v_teams := v_teams || jsonb_build_array(club_event_team_cancel(v_t, p_actor, p_actor_name));
  end loop;
  for v_s in select s.id, s.state from club_event_signups s
              where s.event_id = p_event and s.state = 'coming' and s.kind = 'family'
              order by s.created_at, s.id for update loop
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
  return jsonb_build_object('signups', v_out, 'teams', v_teams);
end $function$;
revoke all on function public.club_event_paid_cancel(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_paid_cancel(uuid, uuid, uuid, text) to service_role;

-- ── C1: the whole-refund paths never end a team list in a family's state ──────────────────────────────────────────────────
create or replace function public.club_event_refund_ends_signup(p_r public.club_event_refunds)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype;
begin
  select * into v_m from club_event_payments where id = p_r.payment_id;
  if v_m.signup_id is null then return; end if;
  select * into v_s from club_event_signups where id = v_m.signup_id;
  if not found then return; end if;
  -- ▶ 641 (C1): a team list ends only with the cancel, or when everyone on it is taken off; a refund never ends it.
  if v_s.kind = 'team' then return; end if;
  if p_r.reason = 'take_off' then
    if v_s.state = 'taken_off' then return; end if;
    -- ▶ 586: the people and the contact stay until the clean-up (ruling 3); the answers go now.
    if v_s.submission_id is not null then delete from club_form_submissions where id = v_s.submission_id; end if;
    update club_event_signups set state = 'taken_off', submission_id = null,
           ended_at = coalesce(ended_at, now()), updated_at = now() where id = v_s.id;
  elsif p_r.whole and v_s.state = 'coming' then
    update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
  end if;
end $function$;

create or replace function public.club_event_signup_off_refunded(p_signup uuid, p_state text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_s public.club_event_signups%rowtype;
begin
  select * into v_s from club_event_signups where id = p_signup;
  if not found then return; end if;
  if v_s.submission_id is not null then delete from club_form_submissions where id = v_s.submission_id; end if;
  -- ▶ 641 (C1): a team list has no "taken off"; its end is 'ended'.
  update club_event_signups set state = case when v_s.kind = 'team' then 'ended' else p_state end, submission_id = null,
         ended_at = coalesce(ended_at, now()), updated_at = now()
   where id = p_signup;
end $function$;

-- ── Confirm received on a cancelled bill (83A, C3) and the figure the window showed (C8) ──────────────────────────────────
create or replace function public.club_event_team_bill_received(p_org uuid, p_payment uuid, p_on date, p_method text, p_reference text,
  p_actor uuid, p_actor_name text, p_expect int default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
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
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  select * into v from club_event_team_bill_money(v_m.id);
  -- ▶ 641 (83A, C3): a cancelled bill takes only an amount the team said it sent; it then goes on Pending refunds (just below).
  if v_m.state = 'ended' or v_event.cancelled_at is not null then
    if v.waiting <= 0 then
      if v_event.cancelled_at is not null then raise exception using errcode = 'ES034', message = 'club_event_cancelled'; end if;
      raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
    end if;
  end if;
  v_cover := case when v.waiting > 0 then v.waiting else v.uncovered end;
  if v_cover <= 0 then raise exception using errcode = 'ES035', message = 'club_event_already_received'; end if;
  -- ▶ 641 (C8): the figure the window showed is required, not optional.
  if p_expect is null or p_expect <> v_cover then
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
  -- A take-off said yes to while this money was on its way, or a cancel (641): the part above the bill goes on Refund by hand now.
  v_refund := club_event_team_bill_excess(v_m.id, p_actor, p_actor_name);
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('payment_id', v_m.id, 'state', (select state from club_event_payments where id = v_m.id),
    'amountCents', v_cover, 'refundId', v_refund, 'cancelled', v_event.cancelled_at is not null or v_m.state = 'ended');
end $function$;
revoke all on function public.club_event_team_bill_received(uuid, uuid, date, text, text, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_received(uuid, uuid, date, text, text, uuid, text, int) to service_role;

-- ── We've sent it needs the figure the window showed (C8) ─────────────────────────────────────────────────────────────────
create or replace function public.club_event_team_bill_sent(p_org uuid, p_payment uuid, p_team uuid, p_on date, p_method text,
  p_reference text, p_by uuid, p_by_name text, p_expect int default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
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
  -- ▶ 641 (C8): required.
  if p_expect is null or p_expect <> v.uncovered then return jsonb_build_object('ok', false, 'code', 'moved'); end if;
  insert into club_event_team_bill_pays (org_id, payment_id, amount_cents, sent_at, sent_on, sent_method, sent_reference, sent_by, sent_by_name)
  values (v_m.org_id, v_m.id, v.uncovered, now(), p_on, p_method, nullif(btrim(p_reference), ''), p_by, nullif(left(btrim(p_by_name), 120), ''));
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('ok', true, 'amountCents', v.uncovered);
end $function$;
revoke all on function public.club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text, int) to service_role;

-- ── Take it back: on a cancelled bill too (83A), and "already confirmed" said right (C7) ───────────────────────────────────
create or replace function public.club_event_team_bill_take_back(p_org uuid, p_payment uuid, p_team uuid, p_pay uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_m public.club_event_payments%rowtype; v_pay uuid;
begin
  select * into v_m from club_event_payments m
   where m.id = p_payment and m.org_id = p_org and m.rep_team_id = p_team and m.team_name is not null for update;
  -- ▶ 641: a cancelled ('ended') bill keeps the team's Take back for an amount the club hasn't confirmed.
  if not found or v_m.state not in ('held', 'paid', 'ended') then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  select p.id into v_pay from club_event_team_bill_pays p
   where p.payment_id = v_m.id and p.received_on is null and (p_pay is null or p.id = p_pay)
   order by p.created_at desc limit 1;
  if v_pay is null then
    -- ▶ 641 (C7): "received" whenever the club confirmed the line asked about (or any line, when none was named).
    return jsonb_build_object('ok', false, 'code',
      case when exists (select 1 from club_event_team_bill_pays p where p.payment_id = v_m.id and p.received_on is not null
                         and (p_pay is null or p.id = p_pay)) then 'received' else 'unsent' end);
  end if;
  delete from club_event_team_bill_pays where id = v_pay;
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('ok', true);
end $function$;
revoke all on function public.club_event_team_bill_take_back(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_take_back(uuid, uuid, uuid, uuid) to service_role;

-- ── The club's answer: no Say no after a move (Part 4 Session 4B ruling 2), and the figure required (C8) ──────────────────
create or replace function public.club_event_team_request_answer(p_org uuid, p_request uuid, p_yes boolean, p_actor uuid,
  p_actor_name text, p_expect int default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_r public.club_event_team_requests%rowtype; v_m public.club_event_payments%rowtype; v_a int; v_c int; v_amt int; v_out jsonb := '{}'::jsonb;
  v_team uuid; v_s public.club_event_signups%rowtype;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_team_request_answer: who'; end if;
  select * into v_r from club_event_team_requests where id = p_request and org_id = p_org;
  if not found then raise exception using errcode = 'ES071', message = 'club_event_team_request_gone'; end if;
  perform 1 from club_events e where e.id = v_r.event_id for update;
  select * into v_s from club_event_signups s where s.id = v_r.signup_id for update;
  v_team := v_s.rep_team_id;
  if v_r.payment_id is not null then select * into v_m from club_event_payments m where m.id = v_r.payment_id for update; end if;
  select * into v_r from club_event_team_requests where id = p_request for update;
  if v_r.state <> 'open' or v_m.id is null then raise exception using errcode = 'ES071', message = 'club_event_team_request_gone'; end if;
  -- ▶ 641: the club moved the event after this team sent its list, so it takes the people off (it can't say no).
  if not p_yes and club_event_team_after_move(v_s) is not null then
    raise exception using errcode = 'ES074', message = 'club_event_team_request_after_move';
  end if;
  select count(*) filter (where not is_child), count(*) filter (where is_child) into v_a, v_c
    from club_event_signup_people where request_id = v_r.id and coming and taken_off_at is null;
  -- Nothing left on it (the names were taken off another way): close it and answer gone. A return, not a raise, so the close
  -- holds and the club's Needs attention clears (/review).
  if v_a + v_c = 0 then
    update club_event_team_requests set state = 'closed' where id = v_r.id;
    return jsonb_build_object('gone', true);
  end if;
  v_amt := v_a * v_m.adult_cents + v_c * v_m.child_cents;
  -- ▶ 641 (C8): required.
  if p_expect is null or p_expect <> least(v_amt, (select owed from club_event_team_bill_money(v_m.id))) then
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
end $function$;
revoke all on function public.club_event_team_request_answer(uuid, uuid, boolean, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_request_answer(uuid, uuid, boolean, uuid, text, int) to service_role;

-- ── Remove a name: the figure required on a billed list (C8) ──────────────────────────────────────────────────────────────
create or replace function public.club_event_team_person_off(p_org uuid, p_event uuid, p_signup uuid, p_person uuid, p_actor uuid,
  p_actor_name text, p_expect int default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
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
    -- ▶ 641 (C8): required.
    if p_expect is null or p_expect <> least(v_amt, (select owed from club_event_team_bill_money(v_m.id))) then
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
end $function$;
revoke all on function public.club_event_team_person_off(uuid, uuid, uuid, uuid, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_person_off(uuid, uuid, uuid, uuid, uuid, text, int) to service_role;

-- The shared Confirm received (club_event_payment_received) hands a team's bill to club_event_team_bill_received with no figure;
-- with C8 that is refused (ES070), so a team's bill is confirmed only from its own window, which always sends the figure.

-- ── The team list and the bill: open for take-offs after a move, closed to adds; billed again after Put it back (86A) ────────
CREATE OR REPLACE FUNCTION public.club_event_team_list_set(p_org uuid, p_event uuid, p_team uuid, p_team_name text, p_act text, p_people jsonb, p_answers jsonb, p_by uuid, p_by_name text, p_head boolean, p_bill jsonb DEFAULT NULL::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
  -- ▶ 641: sign-ups closed. A list sent before a Move this event may still take people off until the new day (ruling 56, Part 4
  -- Session 4B ruling 2); adding stays closed (club_event_team_list_change refuses an add while closed). Anything else is closed.
  if now() >= club_event_signups_close_at(v_event)
     -- (review 12-13: a priced list whose first send came to $0 has no bill; its take-offs move no money, and the move email offers
     -- them, so the window follows the same "bill or priced" test as the draft path below.)
     and not (v_s.state = 'coming' and (v_bill is not null or v_s.team_priced) and club_event_team_after_move(v_s) is not null
              and now() < club_event_family_until(v_event)) then
    raise exception using errcode = 'ES061', message = 'club_event_team_lists_closed';
  end if;

  -- ▶ 638: a sent list on a priced event changes as a draft and Send the changes (any staff saves; a head coach sends).
  if v_s.state = 'coming' and (v_bill is not null or v_s.team_priced) then
    return club_event_team_list_change(v_event, v_s, v_bill, p_team, p_team_name, p_act, p_people, p_answers, p_by, p_by_name, p_head, p_bill);
  end if;

  if not coalesce(p_head, false) and (p_act <> 'save' or v_s.state in ('coming', 'not_coming')) then
    raise exception using errcode = 'ES066', message = 'club_event_team_list_head_coach';
  end if;
  -- A list whose whole request was said yes to keeps its bill (credited) and isn't sent again.
  -- ▶ 641 (86A): a bill the cancel ended is billed again, as its next version, when a head coach sends after Put it back.
  if v_bill is not null and not exists (select 1 from club_event_payments m where m.id = v_bill and m.state = 'ended') then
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
      -- ▶ 641 (review 12-13): a send after "not coming" or after Put it back is a NEW send, so it is stamped now; a move before it
      -- was known to the team and must not read as "after the list was sent" (club_event_team_after_move).
      update club_event_signups set state = 'coming', ended_at = null, team_name = btrim(p_team_name),
             sent_at = case when v_s.state in ('not_coming', 'ended') then now() else coalesce(sent_at, now()) end, sent_by = coalesce(p_by, sent_by),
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
    -- ▶ 641 (probe 12-13): a save that reopens a "not coming" or cancelled list as a draft clears its old send time, so the Send that
    -- follows is stamped as a new send (the coach's window saves on every tick before it sends).
    update club_event_signups set state = 'saved', ended_at = null, team_name = btrim(p_team_name), updated_at = now(),
           sent_at = case when v_s.state in ('not_coming', 'ended') then null else sent_at end
     where id = v_s.id;
  end if;
  return v_s.id;
end $function$;
revoke all on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) to service_role;

CREATE OR REPLACE FUNCTION public.club_event_team_list_change(p_event club_events, p_s club_event_signups, p_bill_id uuid, p_team uuid, p_team_name text, p_act text, p_people jsonb, p_answers jsonb, p_by uuid, p_by_name text, p_head boolean, p_bill jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_m public.club_event_payments%rowtype;
  v_p jsonb; v_key text; v_row public.club_event_signup_people%rowtype; v_keys text[] := '{}'; v_pos int;
  v_form uuid; v_req uuid; v_open uuid;
  v_add_a int; v_add_c int; v_off int; v_left int; v_mine int;
  v_ua int; v_uc int; v_a int; v_c int; v_total int; v_tax int; v_version int; v_today date := (now() at time zone 'America/Toronto')::date;
  v_noted_a int; v_noted_c int; v_made uuid;
  -- ▶ 641: past sign-ups closing (a list kept open by a move), names may only come off.
  v_closed boolean := now() >= club_event_signups_close_at(p_event);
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
      if v_closed then raise exception using errcode = 'ES061', message = 'club_event_team_lists_closed'; end if;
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
  if v_closed and v_add_a + v_add_c > 0 then
    raise exception using errcode = 'ES061', message = 'club_event_team_lists_closed';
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
end $function$;
revoke all on function public.club_event_team_list_change(public.club_events, public.club_event_signups, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.club_event_team_bill_make(p_event club_events, p_s club_event_signups, p_team uuid, p_team_name text, p_by_name text, p_bill jsonb, p_adults integer, p_children integer, p_check_page boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
  -- ▶ 641 (86A): the bill a cancel ended is billed again as its NEXT VERSION, the same reference and record: its credit notes and
  -- pay lines stay with the versions they belong to (club_event_team_bill_money reads the current version's notes).
  select m.id into v_id from club_event_payments m where m.signup_id = p_s.id and m.team_name is not null and m.state = 'ended' for update;
  if v_id is not null then
    update club_event_payments set state = 'held', ended_at = null, ended_by = null, event_name = p_event.name,
           event_starts_on = p_event.starts_on, price_kind = p_event.price_kind, adult_count = p_adults, child_count = p_children,
           adult_cents = v_ua, child_cents = v_uc, total_cents = v_total, tax_class = v_class, tax_name = v_tax_name,
           tax_rate_bp = v_bp, tax_cents = v_tax, tax_number = case when v_class = 'none' then null else v_number end,
           seller_name = v_seller, refund_policy = v_policy,
           refund_fixed_line = nullif(left(btrim(coalesce(p_bill->>'fixedLine', '')), 400), ''), how_to_pay = btrim(p_event.how_to_pay),
           team_name = btrim(p_team_name), due_on = coalesce(p_event.teams_pay_by, p_event.signup_closes_on, p_event.starts_on),
           team_billed_by_name = nullif(left(btrim(coalesce(p_by_name, '')), 120), ''),
           team_version = team_version + 1, team_reissued_on = v_today, updated_at = now()
     where id = v_id;
    insert into club_event_team_bill_versions (org_id, payment_id, version, issued_on, change, adult_count, child_count,
      adult_cents, child_cents, total_cents, tax_cents, by_name)
    select m.org_id, m.id, m.team_version, v_today, 'again', m.adult_count, m.child_count, m.adult_cents, m.child_cents,
           m.total_cents, m.tax_cents, m.team_billed_by_name
      from club_event_payments m where m.id = v_id;
    perform club_event_team_bill_settle(v_id);
    return v_id;
  end if;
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
end $function$;
revoke all on function public.club_event_team_bill_make(public.club_events, public.club_event_signups, uuid, text, text, jsonb, int, int, boolean) from public, anon, authenticated;

-- ── Part 4's one reminder for a team's request after a move (Needs attention only, never an email to the team) ──────────
-- An open request on a list the club moved after it was sent, unanswered 7 days after the later of its asking and the move. The
-- database claims each once; the daily job gives a claim back when its notice could not go.
create or replace function public.club_event_team_reminders_due(p_now timestamptz)
returns table (request_id uuid, org_id uuid, event_id uuid, signup_id uuid)
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  return query
  with due as (
    select q.id from club_event_team_requests q
      join club_event_signups s on s.id = q.signup_id
      join club_events e on e.id = q.event_id
     where q.state = 'open' and q.reminded_at is null and e.cancelled_at is null
       and club_event_team_after_move(s) is not null
       and greatest(q.asked_at, club_event_team_after_move(s)) <= p_now - interval '7 days'
       and p_now < club_event_family_until(e)
     for update of q skip locked
  )
  update club_event_team_requests q set reminded_at = p_now
    from due
   where q.id = due.id
  returning q.id, q.org_id, q.event_id, q.signup_id;
end $function$;
revoke all on function public.club_event_team_reminders_due(timestamptz) from public, anon, authenticated;
grant execute on function public.club_event_team_reminders_due(timestamptz) to service_role;

commit;

notify pgrst, 'reload schema';
