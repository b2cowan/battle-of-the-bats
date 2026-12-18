-- 663_a_camp_is_added_with_its_sessions.sql
--
-- Board Ready Stage 7, Session 2 hardening (owner 2026-12-18, the /review of the camps build, data lens findings 1 and 2):
-- ADDING a camp was two requests (the event row, then its sessions), so a failure between them, or a failed clean-up, left a camp
-- with no session; and a second Add after a lost response made a second event that was then deleted, telling the club "a session
-- needs fixing" while the first camp stood. One function now does both in one transaction.
--
-- club_event_add_camp(p_org, p_event, p_sessions)
--   p_event     the event row as the app inserts it (snake_case column names, exactly the keys of the app's insert); org_id is set
--               here, never read from it. Only the keys it holds are written, so every column default still applies.
--   p_sessions  the same list club_event_sessions_set takes (mig 660).
--   Returns { ok: true, event: <the row, AFTER the sessions moved its dates (mig 660's follow trigger)>, retry?: true }
--        or { ok: false, code: 'none' | 'not_found' | the refusal code of the sessions set }.
--   · A RETRY (any of these session ids already belongs to a camp of this club) answers with that camp, writes nothing, retry true.
--   · Two Adds of the same sessions at once queue behind each other (a transaction advisory lock on the first session id), so the
--     second one is the retry.
--   · A session id that belongs to ANOTHER club's session is not_found (never adopted).
--   · A refused sessions list rolls the event row back (the inner block's exception handler), so no camp is left behind; a
--     trigger's own refusal (ES080, ES082, a CHECK) rolls the whole call back and reaches the app as an error.
--
-- ⚠ Dynamic INSERT: the column list is the keys of p_event, quoted with quote_ident and read back through
--   jsonb_populate_record(null::club_events, …), so a key that is not a column of club_events fails the call and a value is cast by
--   the column's own type. Service role only (the last lines), like club_event_sessions_set.
--
-- Function only, no table or column: invisible to the schema drift check (MANUAL_PROD_STEPS.json, 663). ORDER: after mig 660, and
-- before the camps code is served on production (until then nothing calls it; the camps hold keeps a camp from being added anyway).

begin;

create or replace function public.club_event_add_camp(p_org uuid, p_event jsonb, p_sessions jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ids    uuid[];
  v_row    jsonb;
  v_cols   text;
  v_new    club_events%rowtype;
  v_found  club_events%rowtype;
  v_set    jsonb;
  v_code   text;
begin
  if jsonb_typeof(p_event) is distinct from 'object' then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if jsonb_typeof(p_sessions) is distinct from 'array' or jsonb_array_length(p_sessions) = 0 then
    return jsonb_build_object('ok', false, 'code', 'none');
  end if;
  v_ids := array(select (x->>'id')::uuid from jsonb_array_elements(p_sessions) x);
  v_row := p_event || jsonb_build_object('org_id', p_org);

  -- Two Adds of the same sessions queue here; the second finds the first's camp below.
  perform pg_advisory_xact_lock(hashtextextended('club_event_add_camp:' || (select min(i::text) from unnest(v_ids) i), 0));

  if exists (select 1 from club_event_sessions where id = any (v_ids) and org_id <> p_org) then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  -- A retry: these sessions are already a camp of this club's.
  select e.* into v_found
    from club_events e join club_event_sessions s on s.event_id = e.id
   where s.id = any (v_ids) and e.org_id = p_org
   limit 1;
  if found then
    return jsonb_build_object('ok', true, 'retry', true, 'event', to_jsonb(v_found));
  end if;

  select string_agg(quote_ident(k), ', ') into v_cols from jsonb_object_keys(v_row) k;

  begin
    execute format('insert into club_events (%1$s) select %1$s from jsonb_populate_record(null::club_events, $1) returning *', v_cols)
      into v_new using v_row;
    v_set := club_event_sessions_set(p_org, v_new.id, p_sessions);
    if not coalesce((v_set->>'ok')::boolean, false) then
      raise exception 'camp add refused' using errcode = 'ES089', detail = coalesce(v_set->>'code', 'refused');
    end if;
  exception when sqlstate 'ES089' then
    get stacked diagnostics v_code = pg_exception_detail;
    return jsonb_build_object('ok', false, 'code', coalesce(v_code, 'refused'));
  end;

  -- The sessions moved the event's days and time (mig 660); read the row as the database now holds it.
  select * into v_new from club_events where id = v_new.id;
  return jsonb_build_object('ok', true, 'event', to_jsonb(v_new));
end;
$$;

revoke all on function public.club_event_add_camp(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_add_camp(uuid, jsonb, jsonb) to service_role;

notify pgrst, 'reload schema';

commit;
