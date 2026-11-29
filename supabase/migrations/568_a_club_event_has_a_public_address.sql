-- 568_a_club_event_has_a_public_address.sql
--
-- Board Ready Stage 5, Part 3, Session 2: the public event page (build prompt
-- docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md Session 2; plan BOARD_READY_PLAN.md §5 Stage 5, Part 3 Session 1
-- ruling 2, ruled A 2026-11-28).
--
-- THE EVENT'S ADDRESS: /{club}/events/{name}-{year} ("year-end-banquet-2027"). Ruling 2, as ruled:
--   - made the first time the event is Everyone (when it is added, for most), from the name and the first day's year;
--   - never changed by a rename or a new day (a link already sent keeps working);
--   - a second of the same name that year gets "-2" (then "-3", …);
--   - a deleted event's address is never given out again: its row stays, event_id set null, and its words become
--     "gone-" and a hash of them, so the event's name does not outlive it (/legal 2026-11-29, BOARD_READY_STAGE5_P3_S2_BUILD_RECHECK.md
--     SHOULD 1; owner 2026-11-29 "yes, both, re-apply") while the "-2" loop still sees the address as taken;
--   - a Club staff event has no address until it is first Everyone, so its name never sits in a link (/legal). One that goes
--     back to Club staff keeps its address, which then shows the club site's page-not-found (the public read asks Shown to).
-- The address decides nothing about who may see the event: the public read asks club_events.shown_to, the club's plan and the
-- Events hold every time.
--
-- Written only by the trigger below (no code path makes an address, so none can make a second rule). Server-only (326's shape):
-- RLS on, no policies, service_role only; the function SECURITY DEFINER with its own search_path pin (mig 554). Function and
-- trigger changes are invisible to check:migrations (MANUAL_PROD_STEPS.json). Idempotent; the backfill gives every Everyone
-- event that has none its address (dev only today: production has no club_events table until 556).

begin;
set local lock_timeout = '15s';

create table if not exists public.club_event_addresses (
  org_id     uuid not null references public.organizations(id) on delete cascade,
  slug       text not null,
  -- null once the event is deleted: the address stays taken (as "gone-{hash}"), never given out again.
  event_id   uuid references public.club_events(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (org_id, slug),
  constraint club_event_addresses_slug_shape check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100)
);
create unique index if not exists club_event_addresses_one_per_event
  on public.club_event_addresses (event_id) where event_id is not null;

comment on table public.club_event_addresses is
  'The PUBLIC ADDRESS of a club event (Board Ready Stage 5 Part 3, mig 568; Part 3 Session 1 ruling 2): /{club}/events/{slug}, slug = the name and the first day''s year ("year-end-banquet-2027", a second that year "-2"). Made by club_events_address_on_everyone the first time the event is Everyone; never changed by a rename or a new day; a deleted event''s row stays with event_id null so the address is never given out again. Decides nothing about who may see the event: the public read asks club_events.shown_to, the plan and the Events hold each time.';
comment on column public.club_event_addresses.event_id is
  'The event at this address, or null once it was deleted (the address stays taken).';

alter table public.club_event_addresses enable row level security;
revoke all on public.club_event_addresses from anon, authenticated;
grant all on public.club_event_addresses to service_role;

-- The address's words: the letters that don't come apart spelled out (ß ss, æ ae, œ oe, ø o, ł l, đ d, þ th), every other
-- accent taken off (NFKD, then the combining marks dropped: "École" and "Cœur" read ecole and coeur, whatever the database's
-- locale, since lower() then sees ASCII only), lower case, every run of anything else one hyphen, at most 80 characters, then
-- the first day's year. A name with no letter or digit left reads "event". (/review 2026-11-29; STABLE: normalize and lower.)
create or replace function public.club_event_slug_base(p_name text, p_starts_on date)
returns text
language sql
stable
set search_path = public, pg_temp
as $$
  select coalesce(nullif(trim(both '-' from left(trim(both '-' from regexp_replace(
           lower(regexp_replace(normalize(
             replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
               coalesce(p_name, ''),
               'ß', 'ss'), 'Æ', 'AE'), 'æ', 'ae'), 'Œ', 'OE'), 'œ', 'oe'), 'Ø', 'O'), 'ø', 'o'), 'Ł', 'L'), 'ł', 'l'),
               'Đ', 'D'), 'đ', 'd'), 'Þ', 'TH'), 'þ', 'th'), 'ẞ', 'SS'),
             NFKD), '[̀-ͯ]', '', 'g')),
           '[^a-z0-9]+', '-', 'g')), 80)), ''), 'event')
         || '-' || extract(year from p_starts_on)::int::text
$$;

-- A deleted event's address keeps no words of it: when the event goes (event_id set null by the foreign key), the address
-- becomes "gone-" and a hash of what it was. Still taken (the "-2" loop below checks the hash), never readable.
create or replace function public.club_event_addresses_forget_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.event_id is null and old.event_id is not null and old.slug !~ '^gone-[0-9a-f]{32}$' then
    new.slug := 'gone-' || md5(old.slug);
  end if;
  return new;
end;
$$;
revoke all on function public.club_event_addresses_forget_on_delete() from public, anon, authenticated;

drop trigger if exists club_event_addresses_forget_on_delete on public.club_event_addresses;
create trigger club_event_addresses_forget_on_delete
  before update of event_id on public.club_event_addresses
  for each row execute function public.club_event_addresses_forget_on_delete();

-- A deleted event's address made before this trigger: forget its words now.
update public.club_event_addresses set slug = 'gone-' || md5(slug)
 where event_id is null and slug !~ '^gone-[0-9a-f]{32}$';

-- The trigger: an event that is Everyone and has no address gets one. Takes the club's address lock first, so two events of one
-- club made at once never race for the same "-2".
create or replace function public.club_events_address_on_everyone()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_base text;
  v_slug text;
  v_n int := 1;
begin
  if new.shown_to <> 'everyone' then
    return new;
  end if;
  if exists (select 1 from club_event_addresses where event_id = new.id) then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('club_event_addresses:' || new.org_id::text, 0));
  v_base := club_event_slug_base(new.name, new.starts_on);
  v_slug := v_base;
  loop
    -- An address a deleted event held is taken too, though only its hash is kept.
    if not exists (select 1 from club_event_addresses where org_id = new.org_id and slug = 'gone-' || md5(v_slug)) then
      insert into club_event_addresses (org_id, slug, event_id)
      values (new.org_id, v_slug, new.id)
      on conflict (org_id, slug) do nothing;
      exit when found;
    end if;
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n::text;
  end loop;
  return new;
end;
$$;
revoke all on function public.club_events_address_on_everyone() from public, anon, authenticated;
revoke all on function public.club_event_slug_base(text, date) from public, anon, authenticated;
grant execute on function public.club_event_slug_base(text, date) to service_role;

drop trigger if exists club_events_address_on_everyone on public.club_events;
create trigger club_events_address_on_everyone
  after insert or update of shown_to on public.club_events
  for each row execute function public.club_events_address_on_everyone();

-- The backfill: every Everyone event made before this migration, oldest first (so the first of a name keeps the plain address).
do $$
declare
  r record;
begin
  for r in
    select e.id from public.club_events e
     where e.shown_to = 'everyone'
       and not exists (select 1 from public.club_event_addresses a where a.event_id = e.id)
     order by e.created_at, e.id
  loop
    -- Touch shown_to to itself: the trigger makes the address (no other column changes, so 562's let-go trigger, which
    -- watches the day, time and place, has nothing to do).
    update public.club_events set shown_to = shown_to where id = r.id;
  end loop;
end;
$$;

commit;

notify pgrst, 'reload schema';
