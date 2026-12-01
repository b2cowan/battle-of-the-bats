-- 574_a_coach_gives_a_practice_and_the_bill_follows.sql
--
-- Club schedules Stage 5, Session 5B: give and take, the bill follows (plan
-- docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, "Session 5A" and "Stage 5 build prompt, Sessions 5B–5E";
-- §2b T2, T3; the 10 asks of Session 5A and the money rules P1, P2, all ruled as recommended 2026-11-30). Builds on mig 567
-- (Stage 4: like-for-like trades, no money).
--
-- THREE KINDS OF OFFER: `like` (Stage 4, unchanged), `uneven` (a chosen pair that is not like for like), `give` (one side
-- empty: the asked team gives nothing). On a BILLED schedule a give or an uneven trade moves money: the moved slots' own
-- figures at the bill's kept rate (worked out by the server, lib/club-schedule-trade.ts, and stored on each row as 567
-- already does), netted across the offer's weeks, the SAME cents billed to one team and credited to the other — the club's
-- total unchanged to the cent (T2). ⚖ Owner 2026-11-30 ("Accept the cent"): a LATER Send the changes re-shares the whole
-- bill by largest remainder, so it can bill a re-measured team a cent differently than without the trade (as it is already
-- a cent off a slot's own price about one time in four). Send's arithmetic is not changed.
--
-- WHAT CHANGES
--   club_schedules.coach_gives_on           NEW. The second switch (Ask 8 A): gives and uneven offers, billed or not. Off
--                                           everywhere to start. coach_trades_on keeps allowing like for like only.
--   club_schedule_trades.kind               NEW ('like' | 'uneven' | 'give'; existing rows 'like').
--   club_schedule_trades.asked_pays_cents   NEW. Signed: what the ASKED team's bill goes up by (the offering team's down by
--                                           the same); negative the other way; 0 when no money moves. What both coaches
--                                           were shown; the accept refuses to move anything else (Ask 7 A).
--   club_schedule_trades.billed_at_offer    NEW. The schedule had a bill when offered (a like row's is meaningless).
--   club_schedule_trades.send_id            NEW. The trade's money row (below), set on an accept that moved money.
--   club_schedule_trades.ended_reason       gains 'repriced': billed, or a figure changed, while the offer waited (Ask 7 A).
--   club_schedule_sends.kind                gains 'trade': THE TRADE'S MONEY ROW (/dba 2026-11-30, Option S). One landed row
--                                           per accept that moved money: its allocation is the billed team's new bill (so
--                                           club_schedule_bill_pool, club_hand_back_room and every TS pool reader take it
--                                           with no change), its team_values the latest baseline, the billed team up by
--                                           the money and the credited team down by the moved rows' full figure (so the
--                                           next Send the changes neither bills nor credits the trade again), and the credit's
--                                           send_id and the owed-back request's club_schedule_send_id point at it (so the
--                                           request guard, the one-source check, club_request_reverse and the routes treat
--                                           it as a club-sourced request, as a send's). House league's "new since the last
--                                           send" cutoff (TS lastSends' practicesTold) never reads it.
--   club_schedule_send_claim(…)             its 60-second `just_sent` guard skips 'trade' rows, and it refuses any kind but
--                                           the four a send makes (only the accept writes 'trade').
--   club_allocation_create(…)               its `over_line` IF, byte-identical, is wrapped in a test of the transaction
--                                           setting app.club_trade_over_line (Ask 6 A: a line's room never refuses a give
--                                           or an uneven trade). Only the trade accept sets it, around its one call; an RPC
--                                           is its own transaction and set_config is no exposed RPC (as app.club_money_step).
--   club_schedule_trade_offer(…)            NEW SIGNATURE (kind, asked_pays_cents, billed): the switch per kind, a give's
--                                           one side, the figures add up, and for money: both teams' running season, the
--                                           bill's fiscal year, and P2's cap for the credited team.
--   club_schedule_trade_accept(…)           NEW SIGNATURE (p_money): ends `repriced` (Ask 7 A); a give moves the slot to the
--                                           taker, retires the giver's practice and writes the taker a clean one; the money
--                                           step (below) in the same transaction.
--   club_schedule_trade_sweep(…)            the switch per kind; 'repriced' when the billed state changed; 'club_changed' also
--                                           when a team in the offer has a waiting money-back ask on one of its own
--                                           practices in it (the team asked may ask: /review R6, owner 2026-11-30).
--   club_schedule_trades_set(…)             off ends LIKE offers only.
--   club_schedule_gives_set(…)              NEW. The second switch; off ends give and uneven offers. Trades made stay.
--   notifications_*_needs_attention_idx     + 'club_schedule_trade_owed' (Session 5D's money people's notice; the list is the
--                                           live one on dev 2026-11-30, equal to mig 567's).
--
-- THE MONEY STEP (in the accept, a billed schedule and asked_pays_cents ≠ 0). Every check first; after the first write only
-- RAISE (a jsonb refusal after a write would commit the half done):
--   1 · checks: both teams' running season; the bill line's fiscal year (an off-plan bill: its first due date); the billed
--       team's payments sum exactly to the cents; P2's cap — the credited team's room (club_hand_back_room: its bills from
--       this schedule less credits, less what the club owes or paid it back, less waiting asks) is at least the cents —
--       read BEFORE any write; the bill pool read before the new bill joins it.
--   2 · the billed team's NEW bill on the schedule's bill line ("{schedule}, traded time {date}", one split, its payments by
--       P1 from the server), past over_line, filed under its word (club_bill_file_shares, as every bill writer).
--   3 · the trade's money row (kind 'trade', landed, sent_at = clock_timestamp()), its team_values = the latest landed
--       final/changes/bill/trade row's: the billed team up by the MONEY billed; the credited team down by the moved rows'
--       FULL figure, never below 0 (a rounding cent; ⚖ decided in Session 5B, within the ruled cent); the two differ only
--       on a trimmed offer. Never a key removed (a missing key reads "new to the bill").
--   4 · the credited team's credit off its unpaid, unsent payments on the schedule's bills, latest first
--       (club_credit_apply); the rest an `accepted` charge_to_org request (Ask 4 A: nothing to approve, only the payment
--       to record), its season the team's running one.
--   ⚖ THE TRIM (/review R3, owner 2026-11-30, 1A "move the slightly smaller amount on both bills"). Each row's figure is
--     rounded on its own, a team's share once, so a team giving its whole share can come out a cent or so past its room
--     (club_hand_back_room). An offer may then carry the ROOM instead of the rows' sum: only when the sum is past the room
--     by no more than 1 cent per row. The offer step checks the figure IS the room (more room now: `changed`; less:
--     `over_cap`), the accept that it is within a cent a row of the rows' sum and still within the room (`over_cap`); the
--     same trimmed cents are billed, and credited or owed back. The rows keep each slot's true figure (Ask 7 A compares
--     them). THE BASELINE: the billed team's rises by the trimmed money (Send measures a team with one rounded share,
--     which the money matches; the rows' sum would credit it cents it never paid at its next re-measure); the credited
--     team's falls by the rows' full sum, summed here from the stored rows, to no less than 0. A larger excess is
--     refused `over_cap`, as before.
--   ⚖ A trade never writes club_schedule_bill_rates (a permit's first kept rate is a Send's; the server refuses a money
--     offer on a slot whose permit has none).
--
-- ⚖ /dba RULINGS (2026-11-30, Finding #61 in docs/agents/db/DB_ARCHITECTURE_REVIEW.md)
--   1. Option S above (a send row of kind 'trade'), not trade_id source columns on requests and credits.
--   2. The over_line way past is a transaction setting wrapping the unchanged IF (the atomicity check's mutation regex still
--      matches it), not a split of the function.
--   3. LEFTOVER PRACTICES: a give BRINGS BACK the receiving team's own cancelled practice on that slot, through
--      club_practices_write's ON CONFLICT reinstate (Send the changes' own rule since mig 326: the same team, season and
--      slot is the same occurrence, so Stage 4's ruling 2 does not reach it; only the taker's own work returns, nothing of
--      the giver's). Only a NON-cancelled practice of the taker's on the slot refuses a give (`leftover`). Like and uneven
--      trades move practices in place and keep refusing any (567's ruling 2).
--   4. The notice kind joins the indexes now, so 5D needs no migration.
--
-- Server-only (326's shape): RLS on, no policies, service_role only; every function with its own search_path pin. The
-- function changes are invisible to check:migrations (MANUAL_PROD_STEPS.json). Idempotent.

begin;
set local lock_timeout = '15s';

-- ── 1. Columns and constraints ──────────────────────────────────────────────────────────────────────────────────────
alter table public.club_schedules add column if not exists coach_gives_on boolean not null default false;
comment on column public.club_schedules.coach_gives_on is
  'Coaches may give a practice to another team, or trade for one that is not like for like (Stage 5, Ask 8 A; mig 574). Off to start. coach_trades_on allows like for like only.';

alter table public.club_schedule_trades add column if not exists kind text not null default 'like';
alter table public.club_schedule_trades add column if not exists asked_pays_cents bigint not null default 0;
alter table public.club_schedule_trades add column if not exists billed_at_offer boolean not null default false;
alter table public.club_schedule_trades add column if not exists send_id uuid references public.club_schedule_sends(id) on delete set null;

alter table public.club_schedule_trades drop constraint if exists club_schedule_trades_kind;
alter table public.club_schedule_trades add constraint club_schedule_trades_kind check (kind in ('like', 'uneven', 'give'));
alter table public.club_schedule_trades drop constraint if exists club_schedule_trades_like_free;
alter table public.club_schedule_trades add constraint club_schedule_trades_like_free check (kind <> 'like' or asked_pays_cents = 0);
-- A free give on a billed schedule can't exist: money moves when the schedule is billed and the net is not zero, so an
-- unbilled offer moves none.
alter table public.club_schedule_trades drop constraint if exists club_schedule_trades_unbilled_free;
alter table public.club_schedule_trades add constraint club_schedule_trades_unbilled_free check (billed_at_offer or asked_pays_cents = 0);
alter table public.club_schedule_trades drop constraint if exists club_schedule_trades_send_accepted;
alter table public.club_schedule_trades add constraint club_schedule_trades_send_accepted check (send_id is null or state = 'accepted');
alter table public.club_schedule_trades drop constraint if exists club_schedule_trades_ended_reason;
alter table public.club_schedule_trades add constraint club_schedule_trades_ended_reason
  check (ended_reason is null or ended_reason in ('lapsed', 'club_changed', 'switched_off', 'repriced'));
create index if not exists club_schedule_trades_send_idx on public.club_schedule_trades (send_id) where send_id is not null;

comment on column public.club_schedule_trades.kind is
  'like (Stage 4: same length, part, teams and price) | uneven (a chosen pair that is not like for like) | give (one side empty: the asked team gives nothing). Mig 574.';
comment on column public.club_schedule_trades.asked_pays_cents is
  'Signed cents the ASKED team''s bill goes up by when accepted (the offering team''s goes down by the same; negative the other way); 0 = no money moves. The moved slots'' own figures at the bill''s kept rate, netted across the weeks; where rounding alone puts that past what the credited team can still be given back (at most a cent per moved row), that room instead. What both coaches were shown. Mig 574.';
comment on column public.club_schedule_trades.billed_at_offer is
  'The schedule had a bill when the offer was made. A give or uneven offer whose schedule is billed (or unbilled) since ends ''repriced''. Meaningless on a like row. Mig 574.';
comment on column public.club_schedule_trades.send_id is
  'The trade''s money row (club_schedule_sends kind ''trade'') when the accept moved money: the billed team''s new bill, the baseline, the credit and any owed-back request hang off it. Mig 574.';

alter table public.club_schedule_sends drop constraint if exists club_schedule_sends_kind_check;
alter table public.club_schedule_sends
  add constraint club_schedule_sends_kind_check check (kind in ('review', 'final', 'changes', 'bill', 'trade'));
-- A trade's row is written landed, in the accept; a claim never makes one.
alter table public.club_schedule_sends drop constraint if exists club_schedule_sends_trade_landed;
alter table public.club_schedule_sends
  add constraint club_schedule_sends_trade_landed check (kind <> 'trade' or landed_at is not null);

-- ── 2. The send claim: a trade's row never holds a send back, and only a send's kinds are claimed ───────────────────
-- The live body (pg_get_functiondef on dev 2026-11-30, equal to mig 326's) plus the kind test and the `kind <> 'trade'`.
CREATE OR REPLACE FUNCTION public.club_schedule_send_claim(p_org uuid, p_schedule uuid, p_actor uuid, p_kind text, p_reply_by date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id uuid;
begin
  -- Stage 5 (mig 574): 'trade' rows are written by the trade accept, landed; a claim is a send's.
  if p_kind is null or p_kind not in ('review', 'final', 'changes', 'bill') then
    return jsonb_build_object('ok', false, 'code', 'bad_kind');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('club_schedule_send:' || p_schedule::text, 0));
  if not exists (select 1 from club_schedules where id = p_schedule and org_id = p_org) then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if exists (select 1 from club_schedule_sends where schedule_id = p_schedule and kind <> 'trade' and sent_at > now() - interval '60 seconds') then
    return jsonb_build_object('ok', false, 'code', 'just_sent');
  end if;
  insert into club_schedule_sends (org_id, schedule_id, kind, sent_by, reply_by)
  values (p_org, p_schedule, p_kind, p_actor, p_reply_by)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'sendId', v_id);
end;
$function$;

-- ── 3. club_allocation_create: the live body (dev 2026-11-30, equal to mig 326's), its over_line IF wrapped ─────────
CREATE OR REPLACE FUNCTION public.club_allocation_create(p_org uuid, p_actor uuid, p_description text, p_source_line uuid, p_split_method text, p_splits jsonb, p_notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_line      org_budget_lines%ROWTYPE;
  v_direction text;
  v_allocated numeric;
  v_shares    numeric;
  v_alloc     uuid := gen_random_uuid();
  v_split     jsonb;
  v_inst      jsonb;
  v_split_id  uuid;
  v_team      uuid;
  v_year      uuid;
  v_status    text;
  v_through   date;
  v_first_due date;
BEGIN
  IF p_splits IS NULL OR jsonb_typeof(p_splits) <> 'array' OR jsonb_array_length(p_splits) = 0 THEN
    RAISE EXCEPTION 'club_allocation_create: at least one split';
  END IF;
  IF p_split_method NOT IN ('even', 'percentage', 'sessions', 'fixed', 'time') THEN
    RAISE EXCEPTION 'club_allocation_create: no split method %', p_split_method;
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_splits) s WHERE coalesce((s->>'amount')::numeric, 0) <= 0) THEN
    RAISE EXCEPTION 'club_allocation_create: every share above zero';
  END IF;
  SELECT sum((s->>'amount')::numeric) INTO v_shares FROM jsonb_array_elements(p_splits) s;

  -- Only an open season is billed (S3C-09): checked for every team before anything is written.
  FOR v_split IN SELECT * FROM jsonb_array_elements(p_splits) LOOP
    v_team := (v_split->>'teamId')::uuid;
    v_year := (v_split->>'programYearId')::uuid;
    SELECT y.status INTO v_status FROM rep_program_years y JOIN rep_teams t ON t.id = y.team_id
     WHERE y.id = v_year AND t.id = v_team AND t.org_id = p_org;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'club_allocation_create: team % and season % are not this club''s', v_team, v_year;
    END IF;
    -- The team's RUNNING season (rep_team_live_season — the newest draft or active one, the season its payments
    -- are carried by); an older season still marked open is not it.
    IF v_status NOT IN ('draft', 'active') OR v_year IS DISTINCT FROM rep_team_live_season(v_team) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_team);
    END IF;
  END LOOP;

  IF p_source_line IS NOT NULL THEN
    SELECT * INTO v_line FROM org_budget_lines
     WHERE id = p_source_line AND org_id = p_org
     FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'code', 'line_not_found'); END IF;
    IF club_fiscal_year_locked(v_line.fiscal_year_id) THEN RETURN jsonb_build_object('ok', false, 'code', 'year_closed'); END IF;

    SELECT direction INTO v_direction FROM budget_items WHERE id = v_line.item_id;
    IF v_direction = 'in' THEN RETURN jsonb_build_object('ok', false, 'code', 'not_a_cost_line'); END IF;

    -- Stage 5 (mig 574, Ask 6 A): a coach trade's bill moves an amount between two teams and is never refused for the
    -- line's room. Only club_schedule_trade_accept sets this, around its one call.
    IF coalesce(current_setting('app.club_trade_over_line', true), '') <> 'on' THEN
    v_allocated := club_line_allocated(p_source_line);
    IF v_shares > v_line.total_amount - v_allocated + 0.005 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'over_line',
        'planned', v_line.total_amount, 'allocated', v_allocated,
        'left', greatest(v_line.total_amount - v_allocated, 0));
    END IF;
    END IF;
  ELSE
    -- An off-plan bill counts in the year its first installment falls due.
    SELECT min((i->>'dueDate')::date) INTO v_first_due
      FROM jsonb_array_elements(p_splits) s, jsonb_array_elements(s->'installments') i;
    v_through := club_books_closed_through(p_org);
    IF v_through IS NOT NULL AND v_first_due <= v_through THEN
      RETURN jsonb_build_object('ok', false, 'code', 'year_closed');
    END IF;
  END IF;

  INSERT INTO rep_cost_allocations
    (id, org_id, description, total_amount, source_entry_id, source_budget_line_id, created_by, notes)
  VALUES
    (v_alloc, p_org, p_description, v_shares, NULL, p_source_line, p_actor, nullif(btrim(coalesce(p_notes, '')), ''));

  FOR v_split IN SELECT * FROM jsonb_array_elements(p_splits) LOOP
    v_team := (v_split->>'teamId')::uuid;
    v_year := (v_split->>'programYearId')::uuid;
    INSERT INTO rep_allocation_splits
      (allocation_id, team_id, program_year_id, org_id, amount, split_method, split_value, payment_schedule, notes)
    VALUES
      (v_alloc, v_team, v_year, p_org, (v_split->>'amount')::numeric, p_split_method,
       coalesce((v_split->>'splitValue')::numeric, 0), coalesce(v_split->>'paymentSchedule', 'standard'),
       nullif(btrim(coalesce(v_split->>'notes', '')), ''))
    RETURNING id INTO v_split_id;

    FOR v_inst IN SELECT * FROM jsonb_array_elements(v_split->'installments') LOOP
      INSERT INTO rep_allocation_installments (split_id, installment_number, amount, due_date, org_id, team_id)
      VALUES (v_split_id, (v_inst->>'installmentNumber')::integer, (v_inst->>'amount')::numeric,
              (v_inst->>'dueDate')::date, p_org, v_team);
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'allocationId', v_alloc, 'total', v_shares);
END;
$function$;

-- ── 4. The money checks a give or an uneven trade answers at offer and at accept ─────────────────────────────────────
-- Null when it may move `p_cents` from `p_credited` (whose bill goes down) to `p_billed` (whose bill goes up) on this
-- schedule; else the refusal: a team with no running season (`season_closed`, with the team), the bill's fiscal year
-- closed (`year_closed`), or P2's cap (`over_cap`: the credited team's bills from this schedule, less what it already got
-- back or asked back, is less than the cents — club_hand_back_room). `p_first_due`: the billed team's first payment date
-- (an off-plan bill counts in its year); null at offer, before the dates are worked out.
create or replace function public.club_schedule_trade_money_refusal(p_org uuid, p_schedule uuid, p_billed uuid, p_credited uuid,
                                                                     p_cents bigint, p_first_due date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_line    uuid;
  v_year    uuid;
  v_through date;
begin
  if rep_team_live_season(p_billed) is null then return jsonb_build_object('code', 'season_closed', 'teamId', p_billed); end if;
  if rep_team_live_season(p_credited) is null then return jsonb_build_object('code', 'season_closed', 'teamId', p_credited); end if;
  select bill_line_id into v_line from club_schedules where id = p_schedule and org_id = p_org;
  if v_line is not null then
    select fiscal_year_id into v_year from org_budget_lines where id = v_line and org_id = p_org;
    if v_year is not null and club_fiscal_year_locked(v_year) then return jsonb_build_object('code', 'year_closed'); end if;
  else
    v_through := club_books_closed_through(p_org);
    if v_through is not null and coalesce(p_first_due, current_date) <= v_through then return jsonb_build_object('code', 'year_closed'); end if;
  end if;
  if club_hand_back_room(p_org, p_schedule, p_credited, null) < p_cents then
    return jsonb_build_object('code', 'over_cap', 'teamId', p_credited);
  end if;
  return null;
end;
$$;

-- ── 5. The offer ─────────────────────────────────────────────────────────────────────────────────────────────────────
-- p_rows: [{ week, side ('offered'|'asked'), slotId, eventId, startsAt, endsAt, slotTeams, pricedMinutes, cents }], worked
-- out by the server on a read of the schedule at p_version. A give has `offered` rows only, one per week; like and uneven
-- one of each per week. p_asked_pays_cents: Σ offered cents − Σ asked cents on a billed schedule, else 0 — or that sum
-- trimmed to the credited team's room (the header's THE TRIM).
drop function if exists public.club_schedule_trade_offer(uuid, uuid, uuid, integer, uuid, uuid, text, text, jsonb);
create or replace function public.club_schedule_trade_offer(p_org uuid, p_schedule uuid, p_actor uuid, p_version integer,
                                                            p_offering_team uuid, p_asked_team uuid, p_kind text, p_cadence text,
                                                            p_note text, p_rows jsonb, p_asked_pays_cents bigint, p_billed boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_s      club_schedules%rowtype;
  v_trade  uuid;
  v_r      jsonb;
  v_team   uuid;
  v_first  timestamptz;
  v_sum    bigint;
  v_due    bigint;
  v_pays   bigint := coalesce(p_asked_pays_cents, 0);
  v_money  jsonb;
  v_rows   integer := jsonb_array_length(coalesce(p_rows, '[]'::jsonb));
begin
  select * into v_s from club_schedules where id = p_schedule and org_id = p_org for share;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_s.state <> 'final' then return jsonb_build_object('ok', false, 'code', 'not_final'); end if;
  if p_kind is null or p_kind not in ('like', 'uneven', 'give') then return jsonb_build_object('ok', false, 'code', 'bad_rows'); end if;
  if not (case when p_kind = 'like' then v_s.coach_trades_on else v_s.coach_gives_on end) then
    return jsonb_build_object('ok', false, 'code', 'switched_off');
  end if;
  if v_s.version <> p_version then return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version); end if;
  -- The server read the bill as it stands: billed (or not) since is a changed schedule.
  if coalesce(p_billed, false) <> (v_s.allocation_id is not null) then
    return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version);
  end if;
  if p_offering_team = p_asked_team or p_cadence not in ('one', 'weekly') or v_rows = 0
     or (p_cadence = 'one' and v_rows <> case when p_kind = 'give' then 1 else 2 end)
     or exists (select 1 from jsonb_array_elements(p_rows) r
                 where coalesce(r->>'side', '') not in ('offered', 'asked') or (p_kind = 'give' and r->>'side' <> 'offered'))
     or (p_kind = 'like' and coalesce(p_asked_pays_cents, 0) <> 0) then
    return jsonb_build_object('ok', false, 'code', 'bad_rows');
  end if;
  -- The figure both coaches are shown is the rows' own (T2: the same cents both sides); nothing moves on no bill.
  select coalesce(sum(case when r->>'side' = 'offered' then coalesce((r->>'cents')::bigint, 0) else -coalesce((r->>'cents')::bigint, 0) end), 0)
    into v_sum from jsonb_array_elements(p_rows) r;
  -- Or that figure trimmed (THE TRIM): the same way round, smaller, by no more than a cent a row.
  v_due := case when p_billed and p_kind <> 'like' then v_sum else 0 end;
  if v_pays <> v_due and (v_pays = 0 or sign(v_pays) <> sign(v_due) or abs(v_due) - abs(v_pays) not between 1 and v_rows) then
    return jsonb_build_object('ok', false, 'code', 'bad_rows');
  end if;

  for v_r in select * from jsonb_array_elements(p_rows) loop
    v_team := case when v_r->>'side' = 'offered' then p_offering_team else p_asked_team end;
    if (v_r->>'startsAt')::timestamptz <= now() then
      return jsonb_build_object('ok', false, 'code', 'started', 'eventId', v_r->>'eventId');
    end if;
    if not exists (select 1 from club_schedule_slots where id = (v_r->>'slotId')::uuid and schedule_id = p_schedule)
       or not club_schedule_trade_row_stands(p_org, v_team, (v_r->>'slotId')::uuid, (v_r->>'eventId')::uuid,
                                             (v_r->>'startsAt')::timestamptz, (v_r->>'endsAt')::timestamptz,
                                             (v_r->>'slotTeams')::integer) then
      return jsonb_build_object('ok', false, 'code', 'practice_changed', 'eventId', v_r->>'eventId');
    end if;
    if not exists (select 1 from rep_team_events e where e.id = (v_r->>'eventId')::uuid
                     and e.program_year_id is not distinct from rep_team_live_season(v_team)) then
      return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_team);
    end if;
    if exists (select 1 from club_schedule_trade_slots t where t.is_open
                 and (t.slot_id = (v_r->>'slotId')::uuid or t.event_id = (v_r->>'eventId')::uuid)) then
      return jsonb_build_object('ok', false, 'code', 'in_a_trade', 'eventId', v_r->>'eventId');
    end if;
    if exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = (v_r->>'slotId')::uuid and w.waiting) then
      return jsonb_build_object('ok', false, 'code', 'waiting_ask', 'eventId', v_r->>'eventId');
    end if;
  end loop;
  -- A give's taker needs a running season (it gets a practice, and on a bill a share).
  if p_kind = 'give' and rep_team_live_season(p_asked_team) is null then
    return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', p_asked_team);
  end if;
  -- A trimmed figure is the credited team's room and nothing else: more room than that now, and the read is stale. (Less,
  -- and the cap below refuses it.)
  if v_pays <> v_due and club_hand_back_room(p_org, p_schedule, case when v_pays > 0 then p_offering_team else p_asked_team end, null) > abs(v_pays) then
    return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version);
  end if;
  if coalesce(p_asked_pays_cents, 0) <> 0 then
    v_money := club_schedule_trade_money_refusal(p_org, p_schedule,
                 case when p_asked_pays_cents > 0 then p_asked_team else p_offering_team end,
                 case when p_asked_pays_cents > 0 then p_offering_team else p_asked_team end,
                 abs(p_asked_pays_cents), null);
    if v_money is not null then return jsonb_build_object('ok', false) || v_money; end if;
  end if;

  select min((r->>'startsAt')::timestamptz) into v_first from jsonb_array_elements(p_rows) r;
  insert into club_schedule_trades (org_id, schedule_id, offering_team_id, asked_team_id, kind, cadence, note, offered_by,
                                    lapses_at, asked_pays_cents, billed_at_offer)
  values (p_org, p_schedule, p_offering_team, p_asked_team, p_kind, p_cadence,
          nullif(left(btrim(coalesce(p_note, '')), 200), ''), p_actor, v_first, coalesce(p_asked_pays_cents, 0), coalesce(p_billed, false))
  returning id into v_trade;
  insert into club_schedule_trade_slots (trade_id, org_id, week, side, team_id, slot_id, event_id, starts_at, ends_at,
                                         slot_teams, priced_minutes, cents)
  select v_trade, p_org, (r->>'week')::smallint, r->>'side',
         case when r->>'side' = 'offered' then p_offering_team else p_asked_team end,
         (r->>'slotId')::uuid, (r->>'eventId')::uuid, (r->>'startsAt')::timestamptz, (r->>'endsAt')::timestamptz,
         (r->>'slotTeams')::smallint, coalesce((r->>'pricedMinutes')::numeric, 0), coalesce((r->>'cents')::bigint, 0)
    from jsonb_array_elements(p_rows) r
   order by (r->>'slotId'), (r->>'eventId');
  -- Each week: one row a side (like, uneven), or the giving side only (give).
  if exists (select 1 from club_schedule_trade_slots where trade_id = v_trade group by week
              having count(*) <> case when p_kind = 'give' then 1 else 2 end) then
    raise exception 'bad_rows: a week of the trade has the wrong sides';
  end if;
  return jsonb_build_object('ok', true, 'tradeId', v_trade, 'lapsesAt', v_first);
end;
$$;

-- ── 6. THE ACCEPT ────────────────────────────────────────────────────────────────────────────────────────────────────
-- p_money: { billed, cents: {eventId: cents} (the server's figures re-read at p_version), today, installments:
-- [{installmentNumber, amount, dueDate}] (the billed team's, by P1), billName, creditReason, requestDescription,
-- budgetItemId, budgetCategoryId }. A like trade may pass null (Stage 4: nothing moves, nothing is re-priced).
drop function if exists public.club_schedule_trade_accept(uuid, uuid, uuid, uuid, integer);
create or replace function public.club_schedule_trade_accept(p_org uuid, p_team uuid, p_actor uuid, p_trade uuid, p_version integer,
                                                             p_money jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_s        club_schedules%rowtype;
  v_t        club_schedule_trades%rowtype;
  v_r        club_schedule_trade_slots%rowtype;
  v_give     uuid;                                -- the team giving v_r's slot
  v_get      uuid;                                -- the team receiving it
  v_events   uuid[];
  v_moved    jsonb := '[]'::jsonb;
  v_given    jsonb := '[]'::jsonb;
  v_writes   jsonb := '[]'::jsonb;
  v_version  integer;
  v_billed   boolean;
  v_cents    bigint;
  v_money    boolean;
  v_payer    uuid;                                -- the team whose bill goes up
  v_payee    uuid;                                -- the team whose bill goes down
  v_payer_season uuid;
  v_payee_season uuid;
  v_inst     jsonb;
  v_n        integer;
  v_sum      bigint;
  v_due      bigint;                              -- the moved rows' own figure, signed (the money's may be trimmed under it)
  v_rows     integer;
  v_first    date;
  v_hours    numeric;
  v_refusal  jsonb;
  v_pool     uuid[];
  v_res      jsonb;
  v_alloc    uuid;
  v_values   jsonb;
  v_send     uuid;
  v_credit   bigint := 0;
  v_rest     bigint := 0;
  v_today    date := coalesce(nullif(p_money->>'today', '')::date, current_date);
  v_fate     text;
begin
  -- Lock order: the schedule, then the trade (mig 562's writers take the schedule first).
  select s.* into v_s from club_schedules s
   where s.org_id = p_org and s.id = (select t.schedule_id from club_schedule_trades t where t.id = p_trade and t.org_id = p_org)
   for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  select * into v_t from club_schedule_trades where id = p_trade and org_id = p_org for update;
  if not found or v_t.asked_team_id <> p_team then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_t.state <> 'open' then return jsonb_build_object('ok', false, 'code', 'not_open', 'state', v_t.state); end if;
  -- An ending found here is written and returned, so the server sends its notice (Ask 9 A).
  if not (case when v_t.kind = 'like' then v_s.coach_trades_on else v_s.coach_gives_on end) then
    perform club_schedule_trade_close(p_trade, 'ended', 'switched_off', null);
    return jsonb_build_object('ok', false, 'code', 'switched_off', 'ended', true);
  end if;
  if v_t.lapses_at <= now() then
    perform club_schedule_trade_close(p_trade, 'ended', 'lapsed', null);
    return jsonb_build_object('ok', false, 'code', 'lapsed', 'ended', true);
  end if;
  if v_s.state <> 'final' then
    perform club_schedule_trade_close(p_trade, 'ended', 'club_changed', null);
    return jsonb_build_object('ok', false, 'code', 'practice_changed', 'ended', true);
  end if;
  if v_s.version <> p_version then return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version); end if;

  select array_agg(event_id order by event_id) into v_events from club_schedule_trade_slots where trade_id = p_trade;
  perform 1 from rep_team_events where id = any (v_events) and org_id = p_org order by id for update;

  -- ── Every check, for every week, before anything is written: one failing week refuses the whole offer. ──
  -- First, every week still as offered (567: a changed practice anywhere ends it, whatever another week refuses for).
  for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week, side loop
    if v_r.slot_id is null
       or not exists (select 1 from club_schedule_slots where id = v_r.slot_id and schedule_id = v_t.schedule_id)
       or not club_schedule_trade_row_stands(p_org, v_r.team_id, v_r.slot_id, v_r.event_id, v_r.starts_at, v_r.ends_at, v_r.slot_teams) then
      perform club_schedule_trade_close(p_trade, 'ended', 'club_changed', null);
      return jsonb_build_object('ok', false, 'code', 'practice_changed', 'ended', true, 'eventId', v_r.event_id);
    end if;
  end loop;

  -- Ask 7 A: the price must be the one offered. Billed (or unbilled) since, or any week's figure changed: it ends.
  v_billed := v_s.allocation_id is not null;
  if v_t.kind <> 'like' then
    if v_billed <> v_t.billed_at_offer or coalesce((p_money->>'billed')::boolean, false) <> v_billed
       or (v_billed and exists (select 1 from club_schedule_trade_slots r where r.trade_id = p_trade
                                   and (p_money->'cents'->>(r.event_id::text))::bigint is distinct from r.cents)) then
      perform club_schedule_trade_close(p_trade, 'ended', 'repriced', null);
      return jsonb_build_object('ok', false, 'code', 'repriced', 'ended', true);
    end if;
  end if;

  for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week, side loop
    v_give := v_r.team_id;
    v_get := case when v_r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end;
    if not exists (select 1 from rep_team_events e where e.id = v_r.event_id
                     and e.program_year_id is not distinct from rep_team_live_season(v_give)) then
      return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_give);
    end if;
    if rep_team_live_season(v_get) is null then
      return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_get);
    end if;
    -- Case 1 (Ask 6 A): a waiting money-back ask on the slot answers for it until it is withdrawn.
    if exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = v_r.slot_id and w.waiting) then
      return jsonb_build_object('ok', false, 'code', 'waiting_ask', 'eventId', v_r.event_id);
    end if;
    -- Case 3 (Ask 6 A): never give a team a time it handed back and still pays for.
    if exists (select 1 from club_schedule_hand_back_slots hs join club_schedule_hand_backs h on h.id = hs.hand_back_id
                where hs.slot_id = v_r.slot_id and hs.handed_back and h.team_id = v_get and h.state in ('landed', 'accepted')) then
      return jsonb_build_object('ok', false, 'code', 'handed_back', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
    -- Fact 2. A trade (in place): any practice of the receiving team's season on the slot refuses (567 ruling 2). A give:
    -- only a live one — its own cancelled one comes back (/dba 2026-11-30 ruling 3). Either way the receiving team must not
    -- already hold the slot.
    if exists (select 1 from rep_team_events e
                where e.club_schedule_slot_id = v_r.slot_id and e.team_id = v_get
                  and e.program_year_id is not distinct from rep_team_live_season(v_get)
                  and (v_t.kind <> 'give' or e.status <> 'cancelled'))
       or exists (select 1 from club_schedule_slot_teams st where st.slot_id = v_r.slot_id and st.team_id = v_get) then
      return jsonb_build_object('ok', false, 'code', 'leftover', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
    -- Both teams free at the other's time, across every live event of theirs (Ask 7 A) but the offer's own practices.
    if exists (select 1 from rep_team_events e
                where e.org_id = p_org and e.team_id = v_get and e.status = 'scheduled' and not (e.id = any (v_events))
                  and e.starts_at < v_r.ends_at
                  and coalesce(e.ends_at, e.starts_at + interval '90 minutes') > v_r.starts_at) then
      return jsonb_build_object('ok', false, 'code', 'busy', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
  end loop;

  -- ── The money's checks (T2, T3, P1, P2; Asks 4–7 A), before anything is written ──
  v_cents := abs(v_t.asked_pays_cents);
  v_money := v_t.kind <> 'like' and v_billed and v_cents > 0;
  if v_money then
    v_payer := case when v_t.asked_pays_cents > 0 then v_t.asked_team_id else v_t.offering_team_id end;
    v_payee := case when v_t.asked_pays_cents > 0 then v_t.offering_team_id else v_t.asked_team_id end;
    v_payer_season := rep_team_live_season(v_payer);
    v_payee_season := rep_team_live_season(v_payee);
    -- The figure is the rows' own, or that trimmed by no more than a cent a row (the offer step held a trimmed one to the
    -- room; the cap below holds it again).
    select coalesce(sum(case when r.side = 'offered' then r.cents else -r.cents end), 0), count(*) into v_due, v_rows
      from club_schedule_trade_slots r where r.trade_id = p_trade;
    if sign(v_t.asked_pays_cents) <> sign(v_due) or abs(v_due) - v_cents not between 0 and v_rows then
      return jsonb_build_object('ok', false, 'code', 'bad_rows');
    end if;
    -- The billed team's payments (P1, from the server) add up to the cents exactly, each above 0 on a real date.
    v_inst := coalesce(p_money->'installments', '[]'::jsonb);
    v_n := case when jsonb_typeof(v_inst) = 'array' then jsonb_array_length(v_inst) else 0 end;
    if v_n = 0 or exists (select 1 from jsonb_array_elements(v_inst) i
                           where coalesce((i->>'amount')::numeric, 0) <= 0 or nullif(i->>'dueDate', '') is null
                              or coalesce((i->>'installmentNumber')::integer, 0) < 1)
       or (select count(distinct (i->>'installmentNumber')::integer) from jsonb_array_elements(v_inst) i) <> v_n then
      return jsonb_build_object('ok', false, 'code', 'bad_rows');
    end if;
    select sum(round((i->>'amount')::numeric * 100))::bigint, min((i->>'dueDate')::date) into v_sum, v_first
      from jsonb_array_elements(v_inst) i;
    if v_sum <> v_cents then return jsonb_build_object('ok', false, 'code', 'bad_rows'); end if;
    v_refusal := club_schedule_trade_money_refusal(p_org, v_t.schedule_id, v_payer, v_payee, v_cents, v_first);
    if v_refusal is not null then return jsonb_build_object('ok', false) || v_refusal; end if;
    -- The pool the credit draws on: the schedule's bills BEFORE this one joins them (as Send the changes, mig 553).
    v_pool := club_schedule_bill_pool(v_t.schedule_id);
    -- The billed team's priced hours of the time it gains, to the hundredth (mig 326: a split's `split_value`).
    select greatest(0.01, round(coalesce(sum(r.priced_minutes), 0) / 60.0, 2)) into v_hours
      from club_schedule_trade_slots r
     where r.trade_id = p_trade
       and (case when r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end) = v_payer;
  end if;

  -- What families and coaches are told (read before the move).
  if v_t.kind = 'give' then
    select coalesce(jsonb_agg(jsonb_build_object('eventId', a.event_id, 'week', a.week, 'startsAt', a.starts_at, 'endsAt', a.ends_at)
                              order by a.week), '[]'::jsonb)
      into v_given from club_schedule_trade_slots a where a.trade_id = p_trade;
    -- The taker's clean practice for each week (the drawing: "the taking team gets a clean practice"): the slot's time and
    -- place, the giver's place WORDS (location, address, field) only — nothing else of the giver's event follows it.
    select coalesce(jsonb_agg(jsonb_build_object(
             'programYearId', rep_team_live_season(v_t.asked_team_id), 'teamId', v_t.asked_team_id, 'name', 'Practice',
             'startsAt', sl.starts_at, 'endsAt', sl.ends_at,
             'location', coalesce(e.location, ''), 'locationAddress', coalesce(e.location_address, ''), 'fieldNumber', coalesce(e.field_number, ''),
             'venueId', sl.org_venue_id, 'facilityId', coalesce(sl.facility_id::text, ''), 'slotId', sl.id) order by r.week), '[]'::jsonb)
      into v_writes
      from club_schedule_trade_slots r
      join club_schedule_slots sl on sl.id = r.slot_id
      join rep_team_events e on e.id = r.event_id
     where r.trade_id = p_trade;
  else
    select coalesce(jsonb_agg(jsonb_build_object(
             'eventId', a.event_id, 'teamId', a.team_id, 'side', a.side, 'week', a.week,
             'fromStartsAt', a.starts_at, 'fromEndsAt', a.ends_at, 'toStartsAt', b.starts_at, 'toEndsAt', b.ends_at)
             order by a.side, a.week), '[]'::jsonb)
      into v_moved
      from club_schedule_trade_slots a
      join club_schedule_trade_slots b on b.trade_id = a.trade_id and b.week = a.week and b.side <> a.side
     where a.trade_id = p_trade;
  end if;

  -- ── WRITES. From here on a refusal RAISES (the whole step rolls back); none returns. ──
  if v_money then
    -- 1 · The billed team's new bill, past the line's room (Ask 6 A) — the setting is on for this one call only.
    perform set_config('app.club_trade_over_line', 'on', true);
    v_res := club_allocation_create(p_org, p_actor,
               coalesce(nullif(btrim(p_money->>'billName'), ''), v_s.name || ', traded time'), v_s.bill_line_id, 'time',
               jsonb_build_array(jsonb_build_object(
                 'teamId', v_payer, 'programYearId', v_payer_season, 'amount', v_cents / 100.0, 'splitValue', v_hours,
                 'paymentSchedule', case when v_n > 1 then 'custom' else 'standard' end, 'notes', null,
                 'installments', v_inst)),
               null);
    perform set_config('app.club_trade_over_line', '', true);
    if not coalesce((v_res->>'ok')::boolean, false) then
      -- Nothing is written yet (the bill refuses before its first insert): answer in words.
      return jsonb_build_object('ok', false) || (v_res - 'ok');
    end if;
    v_alloc := (v_res->>'allocationId')::uuid;
    perform club_bill_file_shares(v_alloc);

    -- 2 · The baseline: the latest landed final, changes, bill or trade row's values, the billed team up by the money
    -- billed (v_cents), the credited team down by the moved rows' full figure (v_due, summed above from the stored rows,
    -- never the client's). Never below 0; no key removed.
    select coalesce(team_values, '{}'::jsonb) into v_values from club_schedule_sends
     where schedule_id = v_t.schedule_id and org_id = p_org and landed_at is not null
       and kind in ('final', 'changes', 'bill', 'trade')
     order by sent_at desc, id desc limit 1;
    v_values := coalesce(v_values, '{}'::jsonb);
    v_values := v_values
      || jsonb_build_object(v_payer::text, coalesce((v_values->>v_payer::text)::bigint, 0) + v_cents)
      || jsonb_build_object(v_payee::text, greatest(0, coalesce((v_values->>v_payee::text)::bigint, 0) - abs(v_due)));

    -- 3 · The trade's money row, landed.
    insert into club_schedule_sends (org_id, schedule_id, kind, sent_at, sent_by, team_ids, landed_at, team_values, billed,
                                     allocation_id)
    values (p_org, v_t.schedule_id, 'trade', clock_timestamp(), p_actor, array[v_t.offering_team_id, v_t.asked_team_id],
            clock_timestamp(), v_values, jsonb_build_object(v_payer::text, v_cents), v_alloc)
    returning id into v_send;

    -- 4 · The credited team: off its unpaid, unsent payments on the schedule's bills, latest first; the rest a request to
    -- pay, accepted (Ask 4 A). A credit on a bill that counts in a closed year RAISES 'year_closed: …'.
    v_credit := club_credit_apply(p_org, v_payee, v_pool, v_cents, p_actor, v_today,
                                  coalesce(nullif(btrim(p_money->>'creditReason'), ''), 'Practice given in a trade'), null, v_send);
    v_rest := v_cents - v_credit;
    if v_rest > 0 then
      perform set_config('app.club_money_step', 'on', true);
      insert into rep_team_payment_requests (org_id, team_id, program_year_id, request_type, amount, description, status,
                                             money_in_meaning, budget_item_id, budget_category_id, budget_line_id,
                                             created_by, reviewed_by, reviewed_at, club_schedule_send_id)
      values (p_org, v_payee, v_payee_season, 'charge_to_org', v_rest / 100.0,
              left(coalesce(nullif(btrim(p_money->>'requestDescription'), ''), 'Practice given: ' || v_s.name), 500),
              'accepted', 'reimbursement',
              nullif(p_money->>'budgetItemId', '')::uuid, nullif(p_money->>'budgetCategoryId', '')::uuid, v_s.bill_line_id,
              p_actor, p_actor, now(), v_send);
      perform set_config('app.club_money_step', '', true);
    end if;
    update club_schedule_sends set settled = jsonb_build_object(v_payee::text, jsonb_build_object('credited', v_credit, 'toPay', v_rest))
     where id = v_send;
  end if;

  -- ── The move ──
  if v_t.kind = 'give' then
    -- 1 · Holders: the giver lets go of each slot, the taker takes it (the count on each slot is kept).
    delete from club_schedule_slot_teams st using club_schedule_trade_slots r
     where r.trade_id = p_trade and st.slot_id = r.slot_id and st.team_id = r.team_id;
    insert into club_schedule_slot_teams (slot_id, team_id, org_id)
    select r.slot_id, v_t.asked_team_id, p_org from club_schedule_trade_slots r where r.trade_id = p_trade;
    -- 2 · The giver's practice goes the club's way: cancelled if its coach worked on it (its records stay with the giving
    -- team), deleted if untouched (club_practice_retire, mig 326).
    for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week loop
      v_fate := club_practice_retire(v_r.event_id);
      v_given := (select jsonb_agg(case when (g->>'eventId')::uuid = v_r.event_id then g || jsonb_build_object('fate', v_fate) else g end)
                    from jsonb_array_elements(v_given) g);
    end loop;
    -- 3 · The taker's clean practice (its own cancelled one on the slot comes back: /dba ruling 3).
    perform club_practices_write(p_org, v_writes);
    v_given := (select jsonb_agg(g || jsonb_build_object('takenEventId',
                  (select e.id from rep_team_events e join club_schedule_trade_slots r on r.slot_id = e.club_schedule_slot_id
                    where r.trade_id = p_trade and r.event_id = (g->>'eventId')::uuid and e.team_id = v_t.asked_team_id
                      and e.program_year_id = rep_team_live_season(v_t.asked_team_id) limit 1)))
                  from jsonb_array_elements(v_given) g);
  else
    -- 567's swap: holders, then each practice moves IN PLACE onto the slot it receives, in one statement.
    delete from club_schedule_slot_teams st using club_schedule_trade_slots r
     where r.trade_id = p_trade and st.slot_id = r.slot_id and st.team_id = r.team_id;
    insert into club_schedule_slot_teams (slot_id, team_id, org_id)
    select r.slot_id, case when r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end, p_org
      from club_schedule_trade_slots r where r.trade_id = p_trade;
    update rep_team_events e set
      club_schedule_slot_id = sl.id,
      starts_at = sl.starts_at, ends_at = sl.ends_at,
      org_venue_id = sl.org_venue_id, org_venue_facility_id = sl.facility_id, section_mask = sl.section_mask,
      location = m.location, location_address = m.location_address, field_number = m.field_number,
      arrival_time = club_trade_arrival(e.arrival_time, e.starts_at, sl.starts_at),
      updated_at = now()
    from (select a.event_id, b.slot_id as onto_slot, eb.location, eb.location_address, eb.field_number
            from club_schedule_trade_slots a
            join club_schedule_trade_slots b on b.trade_id = a.trade_id and b.week = a.week and b.side <> a.side
            join rep_team_events eb on eb.id = b.event_id
           where a.trade_id = p_trade) m
    join club_schedule_slots sl on sl.id = m.onto_slot
    where e.id = m.event_id and e.org_id = p_org;
  end if;

  -- Case 2 (567 step 3, owner 2026-11-29 "A"): the GIVING team's landed hand-back on the slot it gives, and any older
  -- accepted one behind it, closed, so the bill's measure never counts the time again after it moved.
  update club_schedule_hand_back_slots hs set handed_back = false
    from club_schedule_hand_backs h, club_schedule_trade_slots r
   where h.id = hs.hand_back_id and r.trade_id = p_trade and hs.slot_id = r.slot_id
     and h.team_id = r.team_id and hs.handed_back
     and (h.state = 'landed'
          or (h.state = 'accepted' and exists (
                select 1 from club_schedule_hand_back_slots ls join club_schedule_hand_backs lh on lh.id = ls.hand_back_id
                 where ls.slot_id = hs.slot_id and ls.handed_back and lh.team_id = h.team_id and lh.state = 'landed'
                   and coalesce(lh.closed_at, lh.asked_at) > coalesce(h.closed_at, h.asked_at))));
  update club_schedule_slots sl set handed_back_at = null, handed_back_by = null, handed_back_team_id = null
    from club_schedule_trade_slots r
   where r.trade_id = p_trade and sl.id = r.slot_id and sl.handed_back_team_id = r.team_id;

  -- Kept as a hand move (Ask 10 A): a regenerate keeps every slot the offer moved.
  update club_schedule_slots set locked = true, moved_by_hand = true, updated_at = now()
   where id in (select slot_id from club_schedule_trade_slots where trade_id = p_trade);

  perform club_schedule_assert_no_team_twice(v_t.schedule_id);
  update club_schedules set version = version + 1, updated_at = now() where id = v_t.schedule_id
  returning version into v_version;
  perform club_schedule_trade_close(p_trade, 'accepted', null, p_actor);
  if v_send is not null then update club_schedule_trades set send_id = v_send where id = p_trade; end if;
  return jsonb_build_object('ok', true, 'version', v_version, 'scheduleId', v_t.schedule_id, 'cadence', v_t.cadence, 'kind', v_t.kind,
                            'offeringTeamId', v_t.offering_team_id, 'askedTeamId', v_t.asked_team_id,
                            'moved', v_moved, 'given', v_given,
                            'money', case when v_money then jsonb_build_object(
                              'payerTeamId', v_payer, 'payeeTeamId', v_payee, 'cents', v_cents, 'credited', v_credit,
                              'toPay', v_rest, 'allocationId', v_alloc, 'sendId', v_send) else null end);
end;
$$;

-- ── 7. The sweep: the switch per kind, a billed state that changed under a give or uneven offer, and a money-back ask ─
create or replace function public.club_schedule_trade_sweep(p_org uuid default null, p_schedule uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_t      record;
  v_reason text;
  v_out    jsonb := '[]'::jsonb;
begin
  for v_t in
    select t.id, t.org_id, t.schedule_id, t.offering_team_id, t.asked_team_id, t.lapses_at, t.kind, t.billed_at_offer,
           s.coach_trades_on, s.coach_gives_on, s.state as schedule_state, (s.allocation_id is not null) as billed_now
      from club_schedule_trades t join club_schedules s on s.id = t.schedule_id
     where t.state = 'open' and (p_org is null or t.org_id = p_org) and (p_schedule is null or t.schedule_id = p_schedule)
     order by t.id
     for update of t skip locked
  loop
    v_reason := case
      when not (case when v_t.kind = 'like' then v_t.coach_trades_on else v_t.coach_gives_on end) then 'switched_off'
      when v_t.lapses_at <= now() then 'lapsed'
      when v_t.schedule_state <> 'final' then 'club_changed'
      when exists (select 1 from club_schedule_trade_slots r
                    where r.trade_id = v_t.id
                      and (r.slot_id is null
                           or not club_schedule_trade_row_stands(v_t.org_id, r.team_id, r.slot_id, r.event_id,
                                                                 r.starts_at, r.ends_at, r.slot_teams))) then 'club_changed'
      -- /review R6: the team asked may ask money back for its own practice in the offer. The practice stands while the ask
      -- waits, so the ask is read here: the offer ends. (The offering side can't ask; the offer step refuses a waiting one.)
      when exists (select 1 from club_schedule_trade_slots r
                    join club_schedule_hand_back_slots w on w.slot_id = r.slot_id and w.waiting
                    join club_schedule_hand_backs h on h.id = w.hand_back_id and h.team_id = r.team_id
                    where r.trade_id = v_t.id) then 'club_changed'
      -- Ask 7 A: a give or uneven offer whose schedule was billed (or its bill taken off) while it waited. A figure that
      -- changed with no billing change is the server's arithmetic: the accept ends it.
      when v_t.kind <> 'like' and v_t.billed_now <> v_t.billed_at_offer then 'repriced'
      else null end;
    if v_reason is null then continue; end if;
    perform club_schedule_trade_close(v_t.id, 'ended', v_reason, null);
    v_out := v_out || jsonb_build_object('tradeId', v_t.id, 'orgId', v_t.org_id, 'scheduleId', v_t.schedule_id,
                                         'offeringTeamId', v_t.offering_team_id, 'askedTeamId', v_t.asked_team_id,
                                         'reason', v_reason);
  end loop;
  return v_out;
end;
$$;

-- ── 8. The two switches ──────────────────────────────────────────────────────────────────────────────────────────────
-- Neither moves the version. Off ends that switch's open offers only (Ask 8 A: each works on its own); trades made stay.
create or replace function public.club_schedule_trades_set(p_org uuid, p_schedule uuid, p_actor uuid, p_on boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_t   record;
  v_out jsonb := '[]'::jsonb;
begin
  perform 1 from club_schedules where id = p_schedule and org_id = p_org for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  update club_schedules set coach_trades_on = p_on, updated_by = p_actor, updated_at = now() where id = p_schedule;
  if not p_on then
    for v_t in select id, offering_team_id, asked_team_id from club_schedule_trades
                where schedule_id = p_schedule and state = 'open' and kind = 'like' order by id for update loop
      perform club_schedule_trade_close(v_t.id, 'ended', 'switched_off', null);
      v_out := v_out || jsonb_build_object('tradeId', v_t.id, 'offeringTeamId', v_t.offering_team_id,
                                           'askedTeamId', v_t.asked_team_id, 'reason', 'switched_off');
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'on', p_on, 'ended', v_out);
end;
$$;

create or replace function public.club_schedule_gives_set(p_org uuid, p_schedule uuid, p_actor uuid, p_on boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_t   record;
  v_out jsonb := '[]'::jsonb;
begin
  perform 1 from club_schedules where id = p_schedule and org_id = p_org for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  update club_schedules set coach_gives_on = p_on, updated_by = p_actor, updated_at = now() where id = p_schedule;
  if not p_on then
    for v_t in select id, offering_team_id, asked_team_id from club_schedule_trades
                where schedule_id = p_schedule and state = 'open' and kind in ('give', 'uneven') order by id for update loop
      perform club_schedule_trade_close(v_t.id, 'ended', 'switched_off', null);
      v_out := v_out || jsonb_build_object('tradeId', v_t.id, 'offeringTeamId', v_t.offering_team_id,
                                           'askedTeamId', v_t.asked_team_id, 'reason', 'switched_off');
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'on', p_on, 'ended', v_out);
end;
$$;

-- ── 9. The money people's notice (Session 5D) joins the needs-attention indexes (the live list + 'club_schedule_trade_owed')
drop index if exists public.notifications_user_needs_attention_idx;
create index notifications_user_needs_attention_idx
  on public.notifications (user_id, event_type)
  where cleared_at is null
    and event_type in ('assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed', 'card_refund_failed',
                       'card_refund_still_enrolled', 'card_refund_unmatched',
                       'card_refund_whose', 'club_hand_back_asked', 'club_hand_back_unasked',
                       'club_payment_handed_off', 'club_schedule_review', 'club_schedule_trade_offered',
                       'club_schedule_trade_owed',
                       'debit_returned', 'debit_reversed',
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
                       'debit_returned', 'debit_reversed',
                       'house_league_withdraw_request', 'online_payment_not_recorded', 'online_payment_over',
                       'payment_failed', 'payments_ending', 'payments_terms_changed', 'payouts_need_attention',
                       'sponsor_refund_to_finish', 'sponsor_refund_twice',
                       'team_coach_payment_reminder', 'team_money_sent',
                       'team_move_requested', 'team_no_show', 'team_request_filed', 'team_request_holding_payout');

-- ── 10. Grants: server only ──────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.club_schedule_send_claim(uuid, uuid, uuid, text, date) from public, anon, authenticated;
grant execute on function public.club_schedule_send_claim(uuid, uuid, uuid, text, date) to service_role;
revoke all on function public.club_schedule_trade_money_refusal(uuid, uuid, uuid, uuid, bigint, date) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_offer(uuid, uuid, uuid, integer, uuid, uuid, text, text, text, jsonb, bigint, boolean) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_accept(uuid, uuid, uuid, uuid, integer, jsonb) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_sweep(uuid, uuid) from public, anon, authenticated;
revoke all on function public.club_schedule_trades_set(uuid, uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.club_schedule_gives_set(uuid, uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.club_schedule_trade_money_refusal(uuid, uuid, uuid, uuid, bigint, date) to service_role;
grant execute on function public.club_schedule_trade_offer(uuid, uuid, uuid, integer, uuid, uuid, text, text, text, jsonb, bigint, boolean) to service_role;
grant execute on function public.club_schedule_trade_accept(uuid, uuid, uuid, uuid, integer, jsonb) to service_role;
grant execute on function public.club_schedule_trade_sweep(uuid, uuid) to service_role;
grant execute on function public.club_schedule_trades_set(uuid, uuid, uuid, boolean) to service_role;
grant execute on function public.club_schedule_gives_set(uuid, uuid, uuid, boolean) to service_role;

notify pgrst, 'reload schema';

commit;
