-- 591 · A SPONSOR IS COUNTED (Club Website Enhancements Stage 5, Session 5A; plan §6 Stage 5, §7 "Stage 5 asks S1–S18,
-- RULED 2026-12-03"; drawing tabs 3 and 11; /legal docs/agents/legal/SPONSOR_VISIT_COUNTING.md).
--
-- Pass 1 counts: a public page that shows a sponsor sends a small note (5B), the counting route
-- (app/api/public/sponsor-count) hands it here, and this function adds one to a tally. Nothing about a visitor is kept:
-- the tally is one row per sponsor, page (surface and target), day and kind, holding a count. No address, cookie,
-- device, browser, referrer, time of day or account, ever (a guard test holds the columns).
--
--   · S2 (cannot change once counting starts): three kinds from day one: `open` (the page opened), `seen` (the sponsor
--     area scrolled into view, once per page load) and `click` (the sponsor's link pressed). Never a fourth kind.
--   · Opens belong to the PAGE: an `open` or a `seen` fans out to every sponsor showing on that page now, so every
--     sponsor on a strip shares that page's opens. A `click` credits the one sponsor pressed.
--   · The day is the club's (Toronto) day, stamped here, never by the browser.
--   · S7: "Counting since" for a place is max(the place's created day, the club's `began_on`); `began_on` is written by
--     the first note that credited anyone, never guessed here.
--   · No ceiling (owner 2026-12-03, Session 5A: a ceiling cannot tell a busy day from a forged one without an address,
--     and the report's footnote says the counts are not audited).
--   · "Who shows on this page now" is the shipped rule, copied from lib/club-sponsorships.ts and
--     lib/club-sponsorships-server.ts (`placeShowing`, `homeStrip`, `publicSponsorsFor`, `divisionSponsorsFor`,
--     `tournamentSponsorsFor`): a place shows through its last day inclusive; home = club places, the first 20 by
--     position; about = every sponsor with a place showing (a tournament place only under the tournament gate);
--     division = that division's places; tournament = that tournament's places, the first 20, under the gate.
--     The tournament gate is the plan's (`tournamentSponsorsShow`): the route asks it in the app and passes the answer,
--     so the plan table has one home.
--   · No event kind yet (Session 5D widens the place kinds).
--
-- Deleted with the sponsor and with the organization (cascade): the privacy policy's retention line promises it.

-- ── 1 · The tally ────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.club_sponsor_counts (
  org_id      uuid    not null references public.organizations(id) on delete cascade,
  sponsor_id  uuid    not null references public.club_sponsors(id) on delete cascade,
  surface     text    not null check (surface in ('home', 'about', 'division', 'tournament')),
  target_id   uuid,
  day         date    not null,
  kind        text    not null check (kind in ('open', 'seen', 'click')),
  n           integer not null default 0 check (n >= 0),
  constraint club_sponsor_counts_target check ((surface in ('home', 'about')) = (target_id is null)),
  constraint club_sponsor_counts_one_row unique nulls not distinct (sponsor_id, surface, target_id, day, kind)
);
create index if not exists club_sponsor_counts_org_idx on public.club_sponsor_counts (org_id, day);
alter table public.club_sponsor_counts enable row level security;
revoke all on public.club_sponsor_counts from public, anon, authenticated, service_role;
-- no-service-role-grant: club_sponsor_counts — read-only to the server; every write is club_sponsor_count (mig 591)
grant select on public.club_sponsor_counts to service_role;
comment on table public.club_sponsor_counts is
  'How many times a sponsor was counted on one public page on one day (Club Website Stage 5, mig 591). One row per sponsor, surface (home, about, division, tournament), target (the division or tournament; null for home and about), Toronto day and kind (open = the page opened, seen = the sponsor area scrolled into view once per page load, click = the sponsor''s link pressed). An open or seen is written for EVERY sponsor showing on the page, so the sponsors on one page share its opens: never add opens across sponsors. Nothing about a visitor is kept. Written only by club_sponsor_count. Deleted with the sponsor and with the organization.';
comment on column public.club_sponsor_counts.day is 'The club''s day (America/Toronto), stamped by club_sponsor_count, never by the browser.';
comment on column public.club_sponsor_counts.n is 'How many notes were counted for this row. Never a count of people: the same person opening twice counts twice.';

-- ── 2 · The day counting began, per club ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.club_sponsor_counting (
  org_id    uuid primary key references public.organizations(id) on delete cascade,
  began_on  date not null
);
alter table public.club_sponsor_counting enable row level security;
revoke all on public.club_sponsor_counting from public, anon, authenticated, service_role;
-- no-service-role-grant: club_sponsor_counting — read-only to the server; written once by club_sponsor_count (mig 591)
grant select on public.club_sponsor_counting to service_role;
comment on table public.club_sponsor_counting is
  'The Toronto day a club''s first sponsor note was counted (Club Website Stage 5, mig 591, ruling S7). Written by club_sponsor_count with on conflict do nothing, so it is the day counting really began, never a guess. "Counting since" for a place = max(the place''s created day, began_on).';

-- ── 3 · The count ────────────────────────────────────────────────────────────────────────────────────────────────────
-- Answers how many rows it added to (0 = a silent no-op: an unknown, ended or not-showing sponsor, a page the club does
-- not show, a draft season, a tournament not public or not under the gate, or a malformed note).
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
  if p_kind not in ('open', 'seen', 'click') or p_surface not in ('home', 'about', 'division', 'tournament') then return 0; end if;
  if (p_surface in ('home', 'about')) <> (p_target is null) then return 0; end if;
  if (p_kind = 'click') <> (p_sponsor is not null) then return 0; end if;

  -- The page itself: a division of a season the club shows (not a draft); a tournament of the club, public (active or
  -- completed, `getPublicTournamentBySlug`) and under the plan's gate.
  if p_surface = 'division' and not exists (
    select 1 from league_divisions d join league_seasons s on s.id = d.season_id
    where d.id = p_target and s.org_id = p_org and s.status <> 'draft') then return 0; end if;
  if p_surface = 'tournament' and (coalesce(p_tournaments_show, false) = false or not exists (
    select 1 from tournaments t where t.id = p_target and t.org_id = p_org and t.status in ('active', 'completed'))) then return 0; end if;

  -- Who shows on this page now (the shipped rule; see the header).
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
  elsif p_surface = 'division' then
    select array_agg(s.id) into v_ids from club_sponsors s
    where s.org_id = p_org and exists (
      select 1 from club_sponsor_places p
      where p.sponsor_id = s.id and p.org_id = p_org and p.kind = 'division' and p.target_id = p_target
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

  -- In id order, so two notes for one page never take its rows' locks in different orders.
  -- A note never waits long and never fails loudly (/review 2026-12-03): a burst on one page that waits past the
  -- function's 2-second lock limit, or a sponsor deleted between the read above and this write, drops this one note
  -- as a silent 0 rather than holding a shared connection or raising an error report per page view.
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
  'Counts one sponsor note (Club Website Stage 5, mig 591): an open or seen adds one for every sponsor showing on the page now, a click for the one sponsor pressed while it shows there. Stamps the Toronto day; writes the club''s began_on the first time it credits anyone. A note that credits nobody is a silent 0. Called only by the counting route with the service role; it is handed nothing about the visitor.';
