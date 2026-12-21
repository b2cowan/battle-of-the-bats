-- 667_a_session_has_its_own_deposit_and_a_venue_its_province.sql
--
-- Board Ready Stage 7 (camps and clinics), Session 4, first step (build prompt
-- docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md Session 4; owner rulings 2026-12-21, BOARD_READY_PLAN.md §5
-- Stage 7 "Session 4 rulings"). Nothing here moves money.
--
--   1. THE DEPOSIT IS PER SESSION (C10, ruled A 2026-12-17). Mig 660 stored one deposit on the camp (club_events.deposit_cents):
--      drift. It moves to club_event_sessions.deposit_cents; a stored one is copied to each priced session of its camp, never above
--      that session's price. "The rest is due by" stays the camp's one date, so its "only with an event deposit" check goes (the app
--      asks for the date whenever a session has a deposit).
--      ⚠ club_events.deposit_cents is NOT dropped: the code running on production selects it. It is emptied, no longer written, and
--      can be dropped by a later migration once this code is live.
--   2. A VENUE HAS A PROVINCE, optional (/accounting S2: a camp is taxed where it is held). Empty = the club's own billing province
--      is used and the camp window says so; never a block. It is not granted to the browser's role (mig 322 grants named columns), so
--      only the server reads it.
--
-- club_event_sessions_set is 666's body with the deposit (marked 667). Re-runnable. ORDER on production: after 666.
-- The function is invisible to check:migrations (MANUAL_PROD_STEPS.json, 667).

begin;
set local lock_timeout = '15s';

-- ─── 1 · A session's own deposit ────────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_sessions add column if not exists deposit_cents integer;
alter table public.club_event_sessions drop constraint if exists club_event_sessions_deposit;
alter table public.club_event_sessions add constraint club_event_sessions_deposit check (
  deposit_cents is null or (deposit_cents between 1 and 1000000 and price_cents is not null and deposit_cents <= price_cents));
comment on column public.club_event_sessions.deposit_cents is
  'The session''s deposit in cents (C10, mig 667): a family may pay it first, then the rest by the camp''s rest_due_on. Never above the price. Null = all of it is asked once the child is accepted. Tax included, as the price is.';

alter table public.club_events drop constraint if exists club_events_rest_due_with_deposit;

update public.club_event_sessions s
   set deposit_cents = least(e.deposit_cents, s.price_cents)
  from public.club_events e
 where e.id = s.event_id and e.deposit_cents is not null and s.deposit_cents is null and coalesce(s.price_cents, 0) > 0;
update public.club_events set deposit_cents = null where deposit_cents is not null;

comment on column public.club_events.deposit_cents is
  'NOT USED since mig 667: the deposit is per session (club_event_sessions.deposit_cents). Always null. Kept only until the code that selects it has left production, then dropped.';
comment on column public.club_events.rest_due_on is
  'A camp or clinic''s "The rest is due by" (C10, mig 660), one date for the camp, set when any of its sessions has a deposit (the app''s rule since mig 667). A child accepted after it owes all of it at once.';

-- 666's body, plus the deposit.
create or replace function public.club_event_sessions_set(p_org uuid, p_event uuid, p_sessions jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event club_events%rowtype;
  v_ids   uuid[];
  v_bad   record;
  v_offered uuid[] := '{}'; v_more uuid[]; v_sid uuid;
begin
  select * into v_event from club_events where id = p_event and org_id = p_org for no key update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if jsonb_typeof(p_sessions) is distinct from 'array' then return jsonb_build_object('ok', false, 'code', 'none'); end if;
  v_ids := array(select (x->>'id')::uuid from jsonb_array_elements(p_sessions) x);
  if cardinality(v_ids) = 0 and v_event.kind in ('camp', 'clinic') then
    return jsonb_build_object('ok', false, 'code', 'none');
  end if;
  if exists (select 1 from club_event_sessions where id = any (v_ids) and event_id <> p_event) then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  select s.name into v_bad from club_event_sessions s
   where s.event_id = p_event and not (s.id = any (v_ids))
     and exists (select 1 from club_camp_child_sessions c where c.session_id = s.id)
   limit 1;
  if found then return jsonb_build_object('ok', false, 'code', 'has_signups', 'detail', v_bad.name); end if;
  select s.name, club_camp_session_held(s.id) as held into v_bad
    from jsonb_array_elements(p_sessions) x join club_event_sessions s on s.id = (x->>'id')::uuid
   where (x->>'spots')::integer < club_camp_session_held(s.id)
   limit 1;
  if found then return jsonb_build_object('ok', false, 'code', 'spots_below', 'detail', v_bad.name || '|' || v_bad.held); end if;

  insert into club_event_sessions as s (id, event_id, org_id, name, day_mode, days, start_time, end_time, spots, price_cents, early_price_cents, deposit_cents)
  select (x->>'id')::uuid, p_event, p_org, x->>'name', x->>'mode',
         array(select d::date from jsonb_array_elements_text(x->'days') d),
         (x->>'start')::time, (x->>'end')::time, (x->>'spots')::integer,
         nullif(x->>'price', '')::integer, nullif(x->>'earlyPrice', '')::integer, nullif(x->>'deposit', '')::integer  -- 667
    from jsonb_array_elements(p_sessions) x
  on conflict (id) do update set
    name = excluded.name, day_mode = excluded.day_mode, days = excluded.days, start_time = excluded.start_time,
    end_time = excluded.end_time, spots = excluded.spots, price_cents = excluded.price_cents,
    early_price_cents = excluded.early_price_cents, deposit_cents = excluded.deposit_cents  -- 667
  where (s.name, s.day_mode, s.days, s.start_time, s.end_time, s.spots, s.price_cents, s.early_price_cents, s.deposit_cents)
        is distinct from (excluded.name, excluded.day_mode, excluded.days, excluded.start_time, excluded.end_time,
                          excluded.spots, excluded.price_cents, excluded.early_price_cents, excluded.deposit_cents);

  delete from club_event_sessions where event_id = p_event and not (id = any (v_ids));

  if v_event.camp_auto_accept then
    foreach v_sid in array v_ids loop
      v_more := club_camp_offer_locked(v_sid, false);
      v_offered := v_offered || v_more;
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_event_sessions_set(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_sessions_set(uuid, uuid, jsonb) to service_role;

-- ─── 2 · A venue's province ─────────────────────────────────────────────────────────────────────────────────────────

alter table public.org_venues add column if not exists province text;
alter table public.org_venues drop constraint if exists org_venues_province_code;
alter table public.org_venues add constraint org_venues_province_code check (
  province is null or province in ('AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT'));
comment on column public.org_venues.province is
  'The province or territory the venue is in (two letters), optional (mig 667, owner 2026-12-21). A Taxable camp held here takes this province''s GST/HST rate; null = the club''s own billing province. Read by the server only.';

notify pgrst, 'reload schema';

commit;
