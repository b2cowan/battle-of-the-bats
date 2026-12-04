-- 595 · A SPONSOR CAN BE ON AN EVENT (Club Website Enhancements Stage 5, Session 5D; plan §7 "Stage 5 asks", S13 ruled
-- 2026-12-03: a "Sponsored by" line on a club event's page, counted).
--
-- Four changes, all additive (no row changes, nothing on prod to repair):
--   1 · A sponsor's place, a package's place and a deal's place may now be an `event` (three kind CHECKs widened). The
--       target CHECKs need nothing: an event place carries a target like a division's.
--   2 · The tally may now hold an `event` surface (the CHECK on club_sponsor_counts.surface).
--   3 · club_sponsor_count learns the event page: the event is the club's, shown to everyone, not cancelled and not over
--       (the Toronto day, `ends_on` inclusive: the same day the page itself switches to "This event has ended"), and
--       who shows on it is that event's own places. About is unchanged: an event place makes a sponsor show on About
--       exactly as a division's or a team's place does (the shipped rule in lib/club-sponsorships-server.ts).
--   4 · A place goes with its event (the target has no foreign key): the same trigger the other three kinds have.
--
-- Apply AFTER 591 (it replaces club_sponsor_count and widens the table 591 made) and 525/526 (the three place tables).

-- ── 1 · The three place-kind CHECKs ──────────────────────────────────────────────────────────────────────────────────
alter table public.club_sponsor_places drop constraint if exists club_sponsor_places_kind_check;
alter table public.club_sponsor_places
  add constraint club_sponsor_places_kind_check check (kind in ('club', 'division', 'team', 'tournament', 'event'));

alter table public.club_sponsorship_packages drop constraint if exists club_sponsorship_packages_place_kind_check;
alter table public.club_sponsorship_packages
  add constraint club_sponsorship_packages_place_kind_check check (place_kind in ('club', 'division', 'team', 'tournament', 'event'));

alter table public.club_sponsor_deals drop constraint if exists club_sponsor_deals_place_kind_check;
alter table public.club_sponsor_deals
  add constraint club_sponsor_deals_place_kind_check check (place_kind in ('club', 'division', 'team', 'tournament', 'event'));

-- ── 2 · The tally's surface ──────────────────────────────────────────────────────────────────────────────────────────
alter table public.club_sponsor_counts drop constraint if exists club_sponsor_counts_surface_check;
alter table public.club_sponsor_counts
  add constraint club_sponsor_counts_surface_check check (surface in ('home', 'about', 'division', 'tournament', 'event'));
comment on table public.club_sponsor_counts is
  'How many times a sponsor was counted on one public page on one day (Club Website Stage 5, mig 591; the event surface joined in 595). One row per sponsor, surface (home, about, division, tournament, event), target (the division, tournament or event; null for home and about), Toronto day and kind (open = the page opened, seen = the sponsor area scrolled into view once per page load, click = the sponsor''s link pressed). An open or seen is written for EVERY sponsor showing on the page, so the sponsors on one page share its opens: never add opens across sponsors. Nothing about a visitor is kept. Written only by club_sponsor_count. Deleted with the sponsor and with the organization.';

-- ── 3 · The count, now with the event page ───────────────────────────────────────────────────────────────────────────
-- Same body as 591 with two additions: the surface whitelist, the event's own page check and the event's "who shows" branch.
create or replace function public.club_sponsor_count(
  p_org uuid, p_surface text, p_target uuid, p_kind text, p_sponsor uuid, p_tournaments_show boolean
) returns integer
language plpgsql security definer set search_path = public, pg_temp set lock_timeout = '2s' as $$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_ids   uuid[];
  v_n     integer;
begin
  if p_org is null or p_kind is null or p_surface is null then return 0; end if;
  if p_kind not in ('open', 'seen', 'click') or p_surface not in ('home', 'about', 'division', 'tournament', 'event') then return 0; end if;
  if (p_surface in ('home', 'about')) <> (p_target is null) then return 0; end if;
  if (p_kind = 'click') <> (p_sponsor is not null) then return 0; end if;

  -- The page itself: a division of a season the club shows (not a draft); a tournament of the club, public (active or
  -- completed, `getPublicTournamentBySlug`) and under the plan's gate; an event of the club shown to everyone, not
  -- cancelled and not over (`publicEventState`: the page is "coming" only until its last day has passed).
  if p_surface = 'division' and not exists (
    select 1 from league_divisions d join league_seasons s on s.id = d.season_id
    where d.id = p_target and s.org_id = p_org and s.status <> 'draft') then return 0; end if;
  if p_surface = 'tournament' and (coalesce(p_tournaments_show, false) = false or not exists (
    select 1 from tournaments t where t.id = p_target and t.org_id = p_org and t.status in ('active', 'completed'))) then return 0; end if;
  if p_surface = 'event' and not exists (
    select 1 from club_events e
    where e.id = p_target and e.org_id = p_org and e.shown_to = 'everyone' and e.cancelled_at is null and v_today <= e.ends_on) then return 0; end if;

  -- Who shows on this page now (the shipped rule; see 591's header).
  if p_surface = 'home' then
    select array_agg(id) into v_ids from (
      select s.id from club_sponsors s
      where s.org_id = p_org and exists (
        select 1 from club_sponsor_places p
        where p.sponsor_id = s.id and p.org_id = p_org and p.kind = 'club' and (p.ends_on is null or v_today <= p.ends_on))
      order by s.position, s.created_at, s.id
      limit 20) x;
  elsif p_surface = 'about' then
    select array_agg(s.id) into v_ids from club_sponsors s
    where s.org_id = p_org and exists (
      select 1 from club_sponsor_places p
      where p.sponsor_id = s.id and p.org_id = p_org and (p.ends_on is null or v_today <= p.ends_on)
        and (p.kind <> 'tournament' or coalesce(p_tournaments_show, false)));
  elsif p_surface in ('division', 'event') then
    select array_agg(s.id) into v_ids from club_sponsors s
    where s.org_id = p_org and exists (
      select 1 from club_sponsor_places p
      where p.sponsor_id = s.id and p.org_id = p_org and p.kind = p_surface and p.target_id = p_target
        and (p.ends_on is null or v_today <= p.ends_on));
  else
    select array_agg(id) into v_ids from (
      select s.id from club_sponsors s
      cross join lateral (
        select p.created_at, p.id from club_sponsor_places p
        where p.sponsor_id = s.id and p.org_id = p_org and p.kind = 'tournament' and p.target_id = p_target
        order by p.created_at, p.id limit 1) f
      where s.org_id = p_org and exists (
        select 1 from club_sponsor_places p
        where p.sponsor_id = s.id and p.org_id = p_org and p.kind = 'tournament' and p.target_id = p_target
          and (p.ends_on is null or v_today <= p.ends_on))
      order by s.position, f.created_at, f.id
      limit 20) x;
  end if;

  -- A click credits the one sponsor pressed, and only while it shows here.
  if p_kind = 'click' then
    if v_ids is null or not (p_sponsor = any(v_ids)) then return 0; end if;
    v_ids := array[p_sponsor];
  end if;
  if v_ids is null or cardinality(v_ids) = 0 then return 0; end if;

  -- In id order, so two notes for one page never take its rows' locks in different orders. A note never waits long and
  -- never fails loudly (591): a lock wait past the 2-second limit, or a sponsor deleted between the read and this write,
  -- drops this one note as a silent 0.
  begin
    insert into club_sponsor_counts (org_id, sponsor_id, surface, target_id, day, kind, n)
    select p_org, x, p_surface, p_target, v_today, p_kind, 1 from unnest(v_ids) as x order by x
    on conflict (sponsor_id, surface, target_id, day, kind) do update set n = club_sponsor_counts.n + 1;
    get diagnostics v_n = row_count;

    insert into club_sponsor_counting (org_id, began_on) values (p_org, v_today) on conflict (org_id) do nothing;
  exception when lock_not_available or foreign_key_violation then
    return 0;
  end;
  return v_n;
end $$;
revoke all on function public.club_sponsor_count(uuid, text, uuid, text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.club_sponsor_count(uuid, text, uuid, text, uuid, boolean) to service_role;
comment on function public.club_sponsor_count(uuid, text, uuid, text, uuid, boolean) is
  'Counts one sponsor note (Club Website Stage 5, mig 591; the event page joined in 595): an open or seen adds one for every sponsor showing on the page now, a click for the one sponsor pressed while it shows there. Stamps the Toronto day; writes the club''s began_on the first time it credits anyone. A note that credits nobody is a silent 0. Called only by the counting route with the service role; it is handed nothing about the visitor.';

-- ── 4 · A place goes with its event ──────────────────────────────────────────────────────────────────────────────────
-- The place's target has no foreign key (the kinds point at four tables); the function is 525's, shared by every kind.
drop trigger if exists club_sponsor_places_event_gone on public.club_events;
create trigger club_sponsor_places_event_gone after delete on public.club_events
  for each row execute function public.club_sponsor_places_target_gone('event');
