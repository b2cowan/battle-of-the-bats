-- 665 · A TOURNAMENT LIMIT IS ITS OWN FACT (Club Website Stage 8 follow-ups, Phase E "own piece of work", owner 2026-12-12;
-- rulings 2026-12-18: the Access window asks Every tournament / Only the ones ticked; a limited creator's new tournament is
-- ticked for them; every limited role, not only staff, hears only about their own tournaments).
--
-- Until now "limited to some tournaments" was GUESSED from org_member_tournament_assignments: no rows read as "every
-- tournament". tournament_id is ON DELETE CASCADE, so deleting a member's LAST assigned tournament silently made them an
-- unscoped admin of every tournament in the club. After this the club SETS it, on the person:
--
--   organization_members.limited_to_tournaments — true = limited to the tournaments in org_member_tournament_assignments,
--   possibly NONE.
--
-- The code reads "limited" as ONE rule (lib/member-access.ts isLimitedToTournaments), the same shape as the level limit
-- (mig 605): this fact is not false, OR assignment rows exist. Either one narrows; neither can widen. So rows written
-- without the fact (a script, code from before this migration still serving) still limit the person, and a limited person
-- with no rows reaches NO tournament.
--
-- Backfill: TRUE for every non-owner member with at least one assignment row, so no one's access changes on the day it
-- lands (counted 2026-12-18: dev 2 officials, production 1 admin; no owner holds a row on either).
--
-- CHECK: an owner is never limited (sign-in never limits an owner). Unlike the level limit, admin and treasurer CAN be
-- limited to some tournaments (they always could: sign-in limits every role but owner). A role change into owner that
-- forgets to clear the fact is REFUSED, so that write clears it in the same update.
--
-- can_access_tournament (the database's copy of the rule, last replaced in mig 505) now reads the same rule and never
-- limits an owner. Its one policy with live effect is teams_member_read_for_live_feed (team names over a browser session);
-- every other policy that calls it sits on a table whose grants were revoked (migs 310, 465, 466).
--
-- Additive: no new grant (the table's grants cover a new column). Production: apply BEFORE the code that reads it — code
-- ahead of it reads every non-owner as limited with only their ticks (fails closed: an unlimited admin sees no tournament).

alter table public.organization_members
  add column if not exists limited_to_tournaments boolean not null default false;

update public.organization_members m
   set limited_to_tournaments = true
 where m.limited_to_tournaments = false
   and m.role <> 'owner'
   and exists (select 1 from public.org_member_tournament_assignments a where a.org_member_id = m.id);

alter table public.organization_members
  drop constraint if exists organization_members_owner_never_tournament_limited;
alter table public.organization_members
  add constraint organization_members_owner_never_tournament_limited
  check (not (limited_to_tournaments and role = 'owner'));

comment on column public.organization_members.limited_to_tournaments is
  'Club Website Stage 8 follow-ups (mig 665): the club limited this member to some tournaments (org_member_tournament_assignments), possibly none. Read with the rows: limited = this OR any row exists. Never true for an owner.';

create or replace function public.can_access_tournament(t_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.organization_members om
    join public.tournaments t on t.org_id = om.organization_id
    where om.user_id = auth.uid()
      and om.status = 'active'
      and t.id = t_id
      and (
        -- An owner is never limited.
        om.role = 'owner'
        or
        -- Not limited: the club did not set the limit AND no assignment row exists (rows alone still limit).
        (
          not om.limited_to_tournaments
          and not exists (
            select 1 from public.org_member_tournament_assignments
            where org_member_id = om.id
          )
        )
        or
        -- Limited, and this tournament is ticked.
        exists (
          select 1 from public.org_member_tournament_assignments
          where org_member_id = om.id
            and tournament_id = t_id
        )
      )
  );
$function$;
