-- 596 · A CLUB HAS LEVELS, AN AGE LIST AND LABELS (Team Structure Stage 1; plan §7 rulings b, r, s, u, 4, v; the /db
-- review of 2026-12-04 in TEAM_STRUCTURE_STAGE1_BUILD_PROMPT.md "Gate record").
--
-- Levels need no table: they are the existing `rep_team_groups`, shown as "Level" (AD-1). What is new:
--   1 · rep_age_groups — the club's ONE age list (ages, not years). A team's age group is never stored: it is READ from
--       its season's birth years against this list and the sport's birthday rule (lib/team-age-group.ts). No display
--       order: the ages are the order, youngest first. Two age groups never share an age (the exclusion below).
--   2 · rep_team_labels — the club's optional labels (Purple, White), in the club's order (ruling u: inside an age
--       group, teams list by label order, then name).
--   3 · rep_teams.label_id — a team's optional label. NO ACTION DEFERRABLE INITIALLY DEFERRED, not RESTRICT: a label a
--       team uses can't be deleted (the route refuses it by name first; the check still refuses at commit), but a
--       club's own deletion cascades to both its teams and its labels, each in its own cascaded query, and a plain
--       NO ACTION is checked at the end of each of those — so it would depend on which cascade happens to run first.
--       Deferred, the check waits for the end of the transaction, when the club's teams have gone too (review
--       2026-12-04).
--   4 · One guard: a team's level and label are its own club's (BEFORE INSERT OR UPDATE OF org_id, group_id, label_id).
--       0 cross-club level links on dev or prod (2026-12-04). The team move into a club (move_team_into_club, mig 437)
--       clears group_id before it changes org_id, and a coach's own team never carries a label, so it passes.
--   5 · organizations.age_groups_checked_at — when an owner or admin checked the proposed list (ruling r). Null = not
--       checked: every list keeps today's order and tournament entry keeps today's match until it is set. An empty
--       list is a valid checked list.
--
-- RLS on, no policies, no browser grants: every read and write is a server route scoped by org_id (supabaseAdmin).
-- Additive only: no row changes.

-- ── 1 · The age list ─────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.rep_age_groups (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  name         text not null,
  youngest_age smallint not null,
  oldest_age   smallint not null,
  created_at   timestamptz not null default now(),
  constraint rep_age_groups_name_check check (name = btrim(name) and char_length(name) between 1 and 20),
  constraint rep_age_groups_ages_check check (youngest_age between 1 and 30 and oldest_age between youngest_age and 30),
  constraint rep_age_groups_no_overlap exclude using gist (
    org_id with =,
    int4range(youngest_age, oldest_age, '[]') with &&
  )
);
create unique index if not exists rep_age_groups_org_name_key on public.rep_age_groups (org_id, lower(name));

alter table public.rep_age_groups enable row level security;
revoke all on public.rep_age_groups from public, anon, authenticated;
grant select, insert, update, delete on public.rep_age_groups to service_role;

comment on table public.rep_age_groups is
  'A club''s one age list for its rep teams (Team Structure Stage 1, mig 596): each row an age group by AGES (U11 = 10 and 11), not years, so one list serves every season and every sport. A team''s age group is never stored; it is read from its season''s birth years (rep_program_years.born_*) and its sport''s cut-off (organizations.birthday_cutoffs): the entry holding the team''s OLDEST age (ruling s). No display order: youngest first. Two entries never share an age (exclusion rep_age_groups_no_overlap). Written only by the owner/admin routes under /api/admin/rep-teams/age-groups.';

-- ── 2 · The labels ───────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.rep_team_labels (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations(id) on delete cascade,
  name          text not null,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  constraint rep_team_labels_name_check check (name = btrim(name) and char_length(name) between 1 and 20)
);
create unique index if not exists rep_team_labels_org_name_key on public.rep_team_labels (org_id, lower(name));

alter table public.rep_team_labels enable row level security;
revoke all on public.rep_team_labels from public, anon, authenticated;
grant select, insert, update, delete on public.rep_team_labels to service_role;

comment on table public.rep_team_labels is
  'A club''s optional team labels (Purple, White; Team Structure Stage 1, mig 596), in the club''s order (display_order): inside an age group, teams list by label order, then name (ruling u). Never read out of a team''s name (AD-3). Written only by the owner/admin routes under /api/admin/rep-teams/labels.';

-- ── 3 · A team's label ───────────────────────────────────────────────────────────────────────────────────────────────
alter table public.rep_teams add column if not exists label_id uuid;
alter table public.rep_teams drop constraint if exists rep_teams_label_id_fkey;
alter table public.rep_teams
  add constraint rep_teams_label_id_fkey foreign key (label_id) references public.rep_team_labels(id)
  on delete no action deferrable initially deferred;
create index if not exists idx_rep_teams_label_id on public.rep_teams (label_id) where label_id is not null;

comment on column public.rep_teams.label_id is
  'The team''s optional label from its club''s list (rep_team_labels; mig 596). NO ACTION, deferred to commit: a label in use can''t be deleted (the route refuses it by name first). Same club as the team (trigger rep_teams_same_club).';

-- ── 4 · A team's level and label are its own club's ──────────────────────────────────────────────────────────────────
create or replace function public.rep_teams_same_club() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.group_id is not null and not exists (
    select 1 from public.rep_team_groups g where g.id = new.group_id and g.org_id = new.org_id) then
    raise exception 'A team''s level must be one of its own club''s levels' using errcode = 'RT001';
  end if;
  if new.label_id is not null and not exists (
    select 1 from public.rep_team_labels l where l.id = new.label_id and l.org_id = new.org_id) then
    raise exception 'A team''s label must be one of its own club''s labels' using errcode = 'RT002';
  end if;
  return new;
end $$;
revoke all on function public.rep_teams_same_club() from public, anon, authenticated;

drop trigger if exists rep_teams_same_club on public.rep_teams;
create trigger rep_teams_same_club
  before insert or update of org_id, group_id, label_id on public.rep_teams
  for each row execute function public.rep_teams_same_club();

-- ── 5 · The checked mark ─────────────────────────────────────────────────────────────────────────────────────────────
alter table public.organizations add column if not exists age_groups_checked_at timestamptz;
comment on column public.organizations.age_groups_checked_at is
  'When an owner or admin checked the club''s age list (Team Structure Stage 1 ruling r, mig 596). Null = not checked: lists keep today''s order, no "Age not set" band, tournament entry keeps its Division step. Set (with the list) by rep_age_groups_check, called from POST /api/admin/rep-teams/age-groups/check. An empty checked list is valid.';

-- ── 6 · The check: the list and the mark in one transaction ──────────────────────────────────────────────────────────
-- "Looks right" (or "Use it") stores the club's list and marks it checked together, so a failure never leaves a list
-- nobody checked. Refuses a club already checked (RT011): after the check, the list changes row by row in Levels and
-- age groups. The routes refuse to add or change an age group before the check, so the delete below only ever clears
-- leftovers. The CHECKs and the exclusion refuse a bad list (23514, 23P01, 23505) and roll the whole call back.
create or replace function public.rep_age_groups_check(p_org uuid, p_list jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_checked timestamptz;
  v_n integer;
begin
  select age_groups_checked_at into v_checked from public.organizations where id = p_org for update;
  if not found then raise exception 'No such club' using errcode = 'RT010'; end if;
  if v_checked is not null then raise exception 'This club''s age groups are already checked' using errcode = 'RT011'; end if;
  if jsonb_typeof(coalesce(p_list, '[]'::jsonb)) <> 'array' then
    raise exception 'The list must be an array' using errcode = '22023';
  end if;
  delete from public.rep_age_groups where org_id = p_org;
  insert into public.rep_age_groups (org_id, name, youngest_age, oldest_age)
  select p_org, btrim(e->>'name'), (e->>'youngestAge')::smallint, (e->>'oldestAge')::smallint
    from jsonb_array_elements(coalesce(p_list, '[]'::jsonb)) e;
  get diagnostics v_n = row_count;
  update public.organizations set age_groups_checked_at = now() where id = p_org;
  return v_n;
end $$;
revoke all on function public.rep_age_groups_check(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.rep_age_groups_check(uuid, jsonb) to service_role;
