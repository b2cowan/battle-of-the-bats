-- 560_house_league_keeps_its_same_time_rules.sql
--
-- Club schedules Stage 3, Session 3D: house league's "Teams at the same time" (plan
-- docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, Stage 3 build prompt §3D; round 2 Ask 6 A; owner
-- 2026-11-27: "yes to both, go with your recommendation" — a migration, and the rules are saved by Hand out).
-- Practice time's settings were two integers per DIVISION (league_practice_time); a same-time rule names teams in any
-- division and shows in each division's window, so it belongs to the SEASON. /dba 2026-11-27: a table of its own, not a
-- league_seasons column (a hand-out writing the season row after its slot locks would be a new deadlock edge with
-- league_slot_uses_apply, which holds that row FOR SHARE).
--
-- WHAT CHANGES:
--   league_practice_rules — one row per season: `same_time`, the season's rules [{teamIds, when: 'same'|'never'}] (≤ 20),
--     and `version`, which a hand-out compares with the version its window read (`rules_changed` when another hand-out
--     saved rules in between). Server-only (326's shape). Not copied by Start next season: its team ids are this season's.
--   league_practices_hand_out — two trailing parameters, both default NULL so every caller that sends neither behaves
--     exactly as before (the SQL checks in scripts/ call the 7-argument form):
--       p_rules_version: the version the window read (0 when no row). Checked under a per-season lock taken BEFORE the
--         division lock (nothing else takes that key, so no new cycle).
--       p_rules: the season's whole list as the window holds it; checked for SHAPE (an array of ≤ 20 objects, each
--         `when` same|never, each `teamIds` ≥ 2 distinct ids, every one a team of the season — a team gone underneath is
--         `rules_changed`), rebuilt as {teamIds, when} only, and written with the practices (version + 1). What needs
--         names and the time (a team in two at-the-same-time rules, together and apart, R6) is the server's TypeScript,
--         as for the club's rules (lib/league-practice-rules.ts).
--     The signature changes, so the 7-argument function is DROPPED and the 9-argument one granted to service_role only;
--     it now pins search_path to public, pg_temp (mig 554's note: a replacement carries its own pin).
--   The body is 552's (the live one on dev) plus the rules; nothing else in it changes.
--   Function changes are invisible to check:migrations (MANUAL_PROD_STEPS.json).

begin;

-- ── 1. The season's rules ───────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.league_practice_rules (
  season_id  uuid primary key references public.league_seasons(id) on delete cascade,
  org_id     uuid not null references public.organizations(id) on delete cascade,
  same_time  jsonb not null default '[]'::jsonb
             check (jsonb_typeof(same_time) = 'array' and jsonb_array_length(same_time) <= 20),
  version    integer not null default 0 check (version >= 0),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index if not exists league_practice_rules_org_idx on public.league_practice_rules (org_id);

alter table public.league_practice_rules enable row level security;
revoke all on public.league_practice_rules from anon, authenticated;
grant select, insert, update, delete on public.league_practice_rules to service_role;

-- ── 2. The hand-out saves them with the practices ───────────────────────────────────────────────────────────────────
drop function if exists public.league_practices_hand_out(uuid, uuid, uuid, uuid, uuid[], jsonb, jsonb);

create or replace function public.league_practices_hand_out(p_org uuid, p_season uuid, p_division uuid, p_actor uuid,
  p_slots uuid[], p_rows jsonb, p_settings jsonb, p_rules jsonb default null, p_rules_version integer default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', pg_temp
as $function$
declare
  v_code    text;
  v_slot    uuid;
  v_row     jsonb;
  v_sl      club_schedule_slots%rowtype;
  v_mask    smallint;
  v_cap     integer;
  v_minutes integer;
  v_written integer := 0;
  v_removed integer := 0;
  v_team    text;
  v_version integer;
  v_rule    jsonb;
  v_ids     jsonb;
  v_rules   jsonb;
begin
  v_code := league_time_refusal(p_org, p_season, p_division);
  if v_code is not null then return jsonb_build_object('ok', false, 'code', v_code); end if;
  if p_division is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if coalesce(p_settings->>'teamsAtOnce', '1') !~ '^[1-4]$'
     or (p_settings ? 'practiceMinutes' and coalesce(p_settings->>'practiceMinutes', '') !~ '^[0-9]{2,3}$') then
    return jsonb_build_object('ok', false, 'code', 'bad_settings');
  end if;
  v_cap := coalesce((p_settings->>'teamsAtOnce')::integer, 1);
  v_minutes := (p_settings->>'practiceMinutes')::integer;
  if v_minutes is not null and (v_minutes < 15 or v_minutes > 240) then
    return jsonb_build_object('ok', false, 'code', 'bad_settings');
  end if;

  -- Mig 560: the season's same-time rules. The window planned on the version it read; one season-wide lock, taken first.
  if p_rules is not null and p_rules_version is null then
    return jsonb_build_object('ok', false, 'code', 'bad_rules');
  end if;
  if p_rules_version is not null then
    perform pg_advisory_xact_lock(hashtextextended('league_practice_rules:' || p_season::text, 0));
    select version into v_version from league_practice_rules where season_id = p_season and org_id = p_org;
    if coalesce(v_version, 0) <> p_rules_version then
      return jsonb_build_object('ok', false, 'code', 'rules_changed');
    end if;
  end if;
  if p_rules is not null then
    if jsonb_typeof(p_rules) <> 'array' or jsonb_array_length(p_rules) > 20 then
      return jsonb_build_object('ok', false, 'code', 'bad_rules');
    end if;
    v_rules := '[]'::jsonb;
    for v_rule in select * from jsonb_array_elements(p_rules) loop
      if jsonb_typeof(v_rule) <> 'object' or jsonb_typeof(v_rule->'teamIds') is distinct from 'array'
         or coalesce(v_rule->>'when', '') not in ('same', 'never')
         or exists (select 1 from jsonb_array_elements(v_rule->'teamIds') e
                     where jsonb_typeof(e) <> 'string'
                        or (e #>> '{}') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
        return jsonb_build_object('ok', false, 'code', 'bad_rules');
      end if;
      -- Distinct ids in the order sent (the window's order is the sentence's).
      select coalesce(jsonb_agg(to_jsonb(x.id) order by x.ord), '[]'::jsonb) into v_ids
        from (select lower(e #>> '{}') as id, min(o) as ord
                from jsonb_array_elements(v_rule->'teamIds') with ordinality as t(e, o) group by 1) x;
      if jsonb_array_length(v_ids) < 2 then
        return jsonb_build_object('ok', false, 'code', 'bad_rules');
      end if;
      if exists (select 1 from jsonb_array_elements_text(v_ids) x
                  where not exists (select 1 from league_teams t where t.id = x::uuid and t.season_id = p_season)) then
        return jsonb_build_object('ok', false, 'code', 'rules_changed');
      end if;
      v_rules := v_rules || jsonb_build_array(jsonb_build_object('teamIds', v_ids, 'when', v_rule->>'when'));
    end loop;
  end if;

  -- One hand-out of a division at a time: "never twice at once" reads the other slots' practices, which a concurrent
  -- hand-out on other slots would be writing.
  perform pg_advisory_xact_lock(hashtextextended('league_practices_hand_out:' || p_season::text || ':' || p_division::text, 0));
  for v_slot in select distinct s from unnest(coalesce(p_slots, '{}'::uuid[])) s order by 1 loop
    perform 1 from club_schedule_slots where id = v_slot and org_id = p_org for update;
  end loop;
  foreach v_slot in array coalesce(p_slots, '{}'::uuid[]) loop
    if not exists (select 1 from club_schedule_slots sl
                     join club_schedule_slot_programs p on p.slot_id = sl.id
                     join league_slot_uses u on u.slot_id = sl.id
                    where sl.id = v_slot and sl.org_id = p_org and sl.removed_at is null and p.program = 'house_league'
                      and u.season_id = p_season and u.division_id = p_division and u.kind = 'practices') then
      return jsonb_build_object('ok', false, 'code', 'changed', 'slotId', v_slot);
    end if;
  end loop;

  for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    if not ((v_row->>'slotId')::uuid = any (coalesce(p_slots, '{}'::uuid[]))) then
      return jsonb_build_object('ok', false, 'code', 'changed', 'slotId', v_row->>'slotId');
    end if;
    if not exists (select 1 from league_teams t where t.id = (v_row->>'teamId')::uuid
                                                  and t.season_id = p_season and t.division_id = p_division) then
      return jsonb_build_object('ok', false, 'code', 'changed', 'teamId', v_row->>'teamId');
    end if;
    if not exists (select 1 from club_schedule_slots sl
                    where sl.id = (v_row->>'slotId')::uuid
                      and (v_row->>'scheduledAt')::timestamptz >= sl.starts_at
                      and (v_row->>'endsAt')::timestamptz <= sl.ends_at
                      and (v_row->>'endsAt')::timestamptz > (v_row->>'scheduledAt')::timestamptz) then
      return jsonb_build_object('ok', false, 'code', 'changed', 'slotId', v_row->>'slotId');
    end if;
  end loop;

  delete from league_practices lp
   where lp.club_schedule_slot_id = any (coalesce(p_slots, '{}'::uuid[])) and lp.org_id = p_org and lp.scheduled_at > now()
     and not exists (select 1 from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r
                      where (r->>'slotId')::uuid = lp.club_schedule_slot_id and (r->>'teamId')::uuid = lp.team_id);
  get diagnostics v_removed = row_count;

  for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    select * into v_sl from club_schedule_slots where id = (v_row->>'slotId')::uuid;
    -- Stage 2 (mig 552): the slot's part; a part its field no longer offers is the whole field.
    v_mask := case when section_mask_legal(v_sl.section_mask,
                          coalesce((select f.sections from org_venue_facilities f where f.id = v_sl.facility_id), 1::smallint))
                   then v_sl.section_mask else 0 end;
    insert into league_practices (season_id, division_id, team_id, org_id, scheduled_at, ends_at, location, status,
                                  org_venue_id, org_venue_facility_id, section_mask, club_schedule_slot_id)
    values (p_season, p_division, (v_row->>'teamId')::uuid, p_org,
            (v_row->>'scheduledAt')::timestamptz, (v_row->>'endsAt')::timestamptz, nullif(v_row->>'location', ''),
            'scheduled', v_sl.org_venue_id, v_sl.facility_id, v_mask, v_sl.id)
    on conflict (club_schedule_slot_id, team_id) where club_schedule_slot_id is not null
    do update set status = 'scheduled', scheduled_at = excluded.scheduled_at, ends_at = excluded.ends_at,
                  location = excluded.location, org_venue_id = excluded.org_venue_id,
                  org_venue_facility_id = excluded.org_venue_facility_id, section_mask = excluded.section_mask,
                  division_id = excluded.division_id, updated_at = now();
    v_written := v_written + 1;
  end loop;

  -- Teams at once: no instant on a slot holds more live practices than the setting. A part holds one team (round 2
  -- Ask 5 A: Teams at once counts on whole facilities only).
  -- The refusal names the cap that refused it (1 on a part); the caller says its own fixed words for slot_full.
  select case when s.section_mask <> 0 then 1 else v_cap end into v_mask
    from league_practices a
    join club_schedule_slots s on s.id = a.club_schedule_slot_id
   where a.club_schedule_slot_id = any (coalesce(p_slots, '{}'::uuid[])) and a.status <> 'cancelled'
     and (select count(*) from league_practices b
           where b.club_schedule_slot_id = a.club_schedule_slot_id and b.status <> 'cancelled'
             and b.scheduled_at <= a.scheduled_at and b.ends_at > a.scheduled_at)
         > case when s.section_mask <> 0 then 1 else v_cap end
   limit 1;
  if found then
    raise exception 'slot_full: a slot holds % practice(s) at once', v_mask;
  end if;
  -- A team never in two of house league's club-time practices at once — asked of the practices THIS hand-out wrote. A
  -- practice booked by hand is the league admin's own call (the clash read warns of it), never a refusal here.
  select t.name into v_team
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r
    join league_practices a on a.club_schedule_slot_id = (r->>'slotId')::uuid and a.team_id = (r->>'teamId')::uuid
    join league_practices b on b.team_id = a.team_id and b.id <> a.id and b.status <> 'cancelled'
                           and b.club_schedule_slot_id is not null
    join league_teams t on t.id = a.team_id
   where a.scheduled_at < b.ends_at and b.scheduled_at < a.ends_at
   limit 1;
  if found then
    raise exception 'team_twice: % has two practices at once', v_team;
  end if;

  if v_minutes is not null then
    insert into league_practice_time (season_id, division_id, org_id, practice_minutes, teams_at_once, updated_by)
    values (p_season, p_division, p_org, v_minutes, v_cap, p_actor)
    on conflict (season_id, division_id) do update set practice_minutes = excluded.practice_minutes,
      teams_at_once = excluded.teams_at_once, updated_by = excluded.updated_by, updated_at = now();
  end if;
  if v_rules is not null then
    insert into league_practice_rules (season_id, org_id, same_time, version, updated_by)
    values (p_season, p_org, v_rules, 1, p_actor)
    on conflict (season_id) do update set same_time = excluded.same_time, version = league_practice_rules.version + 1,
      updated_by = excluded.updated_by, updated_at = now();
  end if;
  return jsonb_build_object('ok', true, 'written', v_written, 'removed', v_removed);
end;
$function$;

revoke all on function public.league_practices_hand_out(uuid, uuid, uuid, uuid, uuid[], jsonb, jsonb, jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.league_practices_hand_out(uuid, uuid, uuid, uuid, uuid[], jsonb, jsonb, jsonb, integer)
  to service_role;

-- The signature changed: PostgREST must see the 9-argument form before the route sends p_rules (/review 2026-11-27 —
-- a stale schema cache answers PGRST202 and every hand-out fails until a reload; 553's practice).
notify pgrst, 'reload schema';

commit;
