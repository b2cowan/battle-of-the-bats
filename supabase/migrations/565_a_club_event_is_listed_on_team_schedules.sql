-- 565_a_club_event_is_listed_on_team_schedules.sql
--
-- Board Ready Stage 5, Part 2, Session 3: "Also on these schedules" (E11 in the window) and the row it puts on each named
-- team's schedule (E12). Build prompt docs/projects/active/BOARD_READY_STAGE5_P2_BUILD_PROMPT.md Session 3; plan
-- BOARD_READY_PLAN.md §5 Stage 5, Part 2 Session 1 rulings 3, 5 and 13 (all ruled A 2026-11-27).
--
-- WHERE AN EVENT IS LISTED, never who may see it ("Shown to" decides that; E11). One row per thing the window ticked:
--   scope 'rep',    rep_team_id null  → every rep team of the club (read at the time, so a team added later has it too)
--   scope 'rep',    rep_team_id set   → that rep team
--   scope 'season', division_id null  → every division of that house league season
--   scope 'season', division_id set   → that division of that season
-- Nothing listed = no rows (the calendar is where every event shows). "All" and some of the same kind never sit together:
-- club_event_listing_set writes the whole listing at once and refuses the mix.
--
-- Its check refuses a row whose event, team or season is another club's, and a division of another season. A team, season
-- or division that goes takes its rows with it (CASCADE); an archived rep team keeps its row and the readers leave it out
-- ("a team that left the club disappears from the list, and its schedule drops the row").
--
-- Server-only (326's shape): RLS on, no policies, service_role only; every function SECURITY DEFINER with its own
-- search_path pin (mig 554). Function changes are invisible to check:migrations (MANUAL_PROD_STEPS.json). Idempotent.

begin;
set local lock_timeout = '15s';

create table if not exists public.club_event_listings (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.club_events(id) on delete cascade,
  org_id      uuid not null references public.organizations(id) on delete cascade,
  scope       text not null check (scope in ('rep', 'season')),
  rep_team_id uuid references public.rep_teams(id) on delete cascade,
  season_id   uuid references public.league_seasons(id) on delete cascade,
  division_id uuid references public.league_divisions(id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint club_event_listings_shape check (
    (scope = 'rep' and season_id is null and division_id is null)
    or (scope = 'season' and rep_team_id is null and season_id is not null)
  )
);

-- One row per thing listed (a null is "all", so it is folded into the key).
create unique index if not exists club_event_listings_one on public.club_event_listings (
  event_id, scope,
  coalesce(rep_team_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(season_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(division_id, '00000000-0000-0000-0000-000000000000'::uuid)
);
-- The readers: a rep team's schedule (org + scope), a house league team's (season).
create index if not exists club_event_listings_org_idx on public.club_event_listings (org_id, scope);
create index if not exists club_event_listings_season_idx on public.club_event_listings (season_id) where season_id is not null;
create index if not exists club_event_listings_team_idx on public.club_event_listings (rep_team_id) where rep_team_id is not null;
create index if not exists club_event_listings_division_idx on public.club_event_listings (division_id) where division_id is not null;

comment on table public.club_event_listings is
  'Where a CLUB EVENT is listed (Board Ready Stage 5 Part 2 Session 3, mig 565; E11 "Also on these schedules"): a row on each named team''s schedule in the coaches portal and on a house league coach''s team page (E12). scope rep + rep_team_id null = every rep team; scope season + division_id null = every division of that season. It decides where the event is LISTED, never who may see it (club_events.shown_to). Written only by club_event_listing_set.';
comment on column public.club_event_listings.rep_team_id is
  'scope rep: the rep team, or null for every rep team of the club (read at the time; an archived team is left out by the readers).';
comment on column public.club_event_listings.division_id is
  'scope season: the division, or null for every division of the season.';

alter table public.club_event_listings enable row level security;
revoke all on public.club_event_listings from anon, authenticated;
grant all on public.club_event_listings to service_role;

-- The row must be the event's club's, all the way down.
create or replace function public.club_event_listings_check()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from club_events where id = new.event_id and org_id = new.org_id) then
    raise exception 'listing_owner: the event is not this club''s';
  end if;
  if new.rep_team_id is not null
     and not exists (select 1 from rep_teams where id = new.rep_team_id and org_id = new.org_id) then
    raise exception 'listing_team: the team is not this club''s';
  end if;
  if new.season_id is not null
     and not exists (select 1 from league_seasons where id = new.season_id and org_id = new.org_id) then
    raise exception 'listing_season: the season is not this club''s';
  end if;
  if new.division_id is not null
     and not exists (select 1 from league_divisions where id = new.division_id and season_id = new.season_id) then
    raise exception 'listing_division: the division is not of that season';
  end if;
  return new;
end;
$$;

drop trigger if exists club_event_listings_check on public.club_event_listings;
create trigger club_event_listings_check
  before insert or update on public.club_event_listings
  for each row execute function public.club_event_listings_check();

-- The window's listing, all at once (a refusal writes nothing).
--   p_rep      null = not listed on rep teams · [] = every rep team · [ids] = those teams
--   p_seasons  [{ "seasonId": uuid, "divisionIds": null | [ids] }]  (null = every division)
create or replace function public.club_event_listing_set(p_org uuid, p_event uuid, p_rep jsonb, p_seasons jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_season jsonb;
  v_id text;
begin
  -- The event's row lock: two saves of one event's listing take turns.
  perform 1 from club_events where id = p_event and org_id = p_org for update;
  if not found then
    raise exception 'listing_owner: the event is not this club''s';
  end if;
  if p_rep is not null and jsonb_typeof(p_rep) <> 'array' then
    raise exception 'listing_shape: rep teams are a list';
  end if;
  if p_seasons is not null and jsonb_typeof(p_seasons) <> 'array' then
    raise exception 'listing_shape: seasons are a list';
  end if;

  delete from club_event_listings where event_id = p_event;

  if p_rep is not null then
    if jsonb_array_length(p_rep) = 0 then
      insert into club_event_listings (event_id, org_id, scope) values (p_event, p_org, 'rep');
    else
      for v_id in select distinct value from jsonb_array_elements_text(p_rep) loop
        insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (p_event, p_org, 'rep', v_id::uuid);
      end loop;
    end if;
  end if;

  for v_season in select value from jsonb_array_elements(coalesce(p_seasons, '[]'::jsonb)) loop
    if v_season->'divisionIds' is null or jsonb_typeof(v_season->'divisionIds') = 'null'
       or jsonb_array_length(v_season->'divisionIds') = 0 then
      insert into club_event_listings (event_id, org_id, scope, season_id)
      values (p_event, p_org, 'season', (v_season->>'seasonId')::uuid)
      on conflict do nothing;
    else
      for v_id in select distinct value from jsonb_array_elements_text(v_season->'divisionIds') loop
        insert into club_event_listings (event_id, org_id, scope, season_id, division_id)
        values (p_event, p_org, 'season', (v_season->>'seasonId')::uuid, v_id::uuid);
      end loop;
    end if;
  end loop;
end;
$$;

revoke all on function public.club_event_listing_set(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_listing_set(uuid, uuid, jsonb, jsonb) to service_role;
revoke all on function public.club_event_listings_check() from public, anon, authenticated;

commit;
