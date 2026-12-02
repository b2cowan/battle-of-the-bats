-- 586 · A sign-up the club took off the list keeps its names until the clean-up (Board Ready Stage 5 Part 4 follow-up, 2026-12-02).
--
-- Plan of record: docs/projects/active/BOARD_READY_PLAN.md Stage 5, "Part 4 follow-up: the event page, ruled 2026-12-02"
-- (rulings 3 and 7). Build prompt docs/projects/active/EVENT_PAGE_LAYOUT_BUILD_PROMPT.md Session 1. Written ruling:
-- memory/design_decisions.md 2026-12-02 "A CLUB EVENT'S PAGE".
--
-- Both take-offs — "Refund and take off the list" (club_event_refund_ends_signup, from club_event_refund_take_off, _answer and
-- _marked) and the plain "Take off the list" (club_event_signup_end, p_by 'club') — now keep the people and the contact on the
-- sign-up, so the club still finds the family by name under Refunded or Taken off. The ANSWERS (the form submission, health
-- included) are still deleted at once (data minimisation: the ruling keeps the name, the amount, the day and who, not the
-- answers). The whole row goes with every other sign-up of its event in club_event_signup_sweep (mig 581): 90 days after the
-- event, 30 after a cancel — that sweep deletes every row of an eligible event whatever its state, people by cascade.
-- Amends Part 3 ruling 6 ("removed at once") and 4A-6 / 4A-12 ("the names go"); the rest of each stands.
--
-- The plain take-off records who pressed it (taken_off_by_name, the name as written, like a refund's started_by_name). Its
-- function takes one new trailing argument with a default, so the code before this release (four named arguments) still calls it.
-- The family's own "Can't come anymore" (p_by 'family') is unchanged.
--
-- ⚠ Every reader of a sign-up's contact must exclude taken_off (a null contact did that for free before):
-- tests/unit/event-signup-taken-off-readers.test.ts.

begin;

-- ─── 1 · The row may keep its contact once taken off; who took it off ──────────────────────────────────────────────
alter table public.club_event_signups drop constraint if exists club_event_signups_contact_kept;
alter table public.club_event_signups add constraint club_event_signups_contact_kept
  check ((state = 'taken_off' or contact_email is not null) and (contact_email is null) = (contact_name is null));

alter table public.club_event_signups add column if not exists taken_off_by_name text
  check (taken_off_by_name is null or char_length(btrim(taken_off_by_name)) between 1 and 120);

comment on table public.club_event_signups is
  'A SIGN-UP for a club event (Board Ready Stage 5 Part 3 ruling 5, mig 569): no account; the contact gets a signed link (lib/club-event-signup-link.ts, never stored) whose version is link_version. state: see the column. The whole sign-up (people, contact) is removed by club_event_signup_sweep 90 days after the event''s last day, 30 days after a cancel (ruling 6), whatever its state. Never passed to the club''s email lists.';
comment on column public.club_event_signups.state is
  'coming; not_coming (the family''s "Can''t come anymore": its people off, its answers removed at once); taken_off (the club''s "Take off the list" or "Refund and take off the list": its answers removed at once; since mig 586 its people and contact stay until the clean-up, so the club finds it under Taken off or Refunded — a row taken off before mig 586 has no contact); released (mig 578, ruling 7: a paid sign-up''s hold ran out unpaid); ended (mig 584: its money went back on a cancel or a full refund in Stripe, or the cancel ended its hold — names kept on the clean-up''s clock; Put it back never reopens it).';
comment on column public.club_event_signups.contact_email is
  'Where the Your sign-up link goes. Kept on a taken_off sign-up until the clean-up (mig 586; null on one taken off before it) — no email reaches a taken_off sign-up. Never a member of any email list.';
comment on column public.club_event_signups.taken_off_by_name is
  'Who pressed the plain "Take off the list" (mig 586), the name as written then; null for any other state, a refund''s take-off (its refund keeps started_by_name) or one taken off before mig 586.';

-- ─── 2 · Refund and take off: the names stay, the answers go (▶ 586 on mig 584's) ─────────────────────────────────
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
    -- ▶ 586: the people and the contact stay until the clean-up (ruling 3); the answers go now.
    if v_s.submission_id is not null then delete from club_form_submissions where id = v_s.submission_id; end if;
    update club_event_signups set state = 'taken_off', submission_id = null,
           ended_at = coalesce(ended_at, now()), updated_at = now() where id = v_s.id;
  elsif p_r.whole and v_s.state = 'coming' then
    update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
  end if;
end $$;
revoke all on function public.club_event_refund_ends_signup(public.club_event_refunds) from public, anon, authenticated;

-- ─── 3 · The plain take-off: the same, and who pressed it (▶ 586 on mig 584's) ─────────────────────────────────────
drop function if exists public.club_event_signup_end(uuid, uuid, integer, text);
create or replace function public.club_event_signup_end(p_org uuid, p_signup uuid, p_version integer, p_by text,
  p_actor_name text default null)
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
  if found and v_m.state in ('paid', 'clearing')
     -- a payment taken back is the club's to take off, nothing to refund (ruling 4A-9); never the family's.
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
  -- ▶ 586: the people and the contact stay until the clean-up (ruling 7); the answers go now.
  if v_s.submission_id is not null then
    delete from club_form_submissions where id = v_s.submission_id;
  end if;
  update club_event_payments m set contact_name = null, contact_email = null, updated_at = now()
   where m.signup_id = p_signup and m.contact_email is not null
     and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received')
     and m.state <> 'paid'; -- the payer stays on any paid record (ruling 1), a card or bank one too
  update club_event_signups
     set state = 'taken_off', submission_id = null, ended_at = coalesce(ended_at, now()), updated_at = now(),
         taken_off_by_name = nullif(left(btrim(coalesce(p_actor_name, '')), 120), '') -- ▶ 586
   where id = p_signup;
  return 'taken_off';
end $$;
revoke all on function public.club_event_signup_end(uuid, uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.club_event_signup_end(uuid, uuid, integer, text, text) to service_role;

commit;

notify pgrst, 'reload schema';
