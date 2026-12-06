-- 605 · A LEVEL LIMIT IS ITS OWN FACT (Team Structure Stage 3a; walk §624 owner call 2, Stage 3 gate ask ap; the /db call
-- of 2026-12-06 in TEAM_STRUCTURE_STAGE3A_BUILD_PROMPT.md).
--
-- Until now "limited to some levels" was GUESSED from org_member_rep_group_scopes: no rows read as "every level". So any
-- slip that removed a person's last row (deleting their only level, a failed write, a script) handed them the whole club.
-- After this the club SETS it, on the person:
--
--   organization_members.limited_to_levels — true = limited to the levels in org_member_rep_group_scopes, possibly NONE.
--
-- The code reads "limited" as ONE rule (lib/member-access.ts isLimitedToLevels): this fact is not false, OR level rows
-- exist. Either one narrows; neither can widen. So rows written without the fact (a script, code from before this
-- migration still serving) still limit the person, and a limited person with no rows sees NO teams.
--
-- Backfill: TRUE for every member with at least one scope row, so no one's access changes on the day it lands (dev: 1
-- member, the walk login; production: 0, counted 2026-12-06). Owner, admin and treasurer are skipped: they are never
-- limited (sign-in ignores their rows) and the CHECK below refuses them (0 such rows on dev and production, counted).
--
-- Two CHECKs, both counted clean on dev and production before writing:
--   1. owner, admin and treasurer are never limited — the list is GROUP_UNSCOPED_ROLES (lib/member-access.ts); a guard
--      test pins that the two agree. A role change into one of them that forgets to clear the fact is REFUSED (the person
--      keeps the smaller role: less access), so every role-changing write clears it in the same update.
--   2. "Run the teams" (runs_rep_groups, mig 598) only on a limited member — it means nothing otherwise, and a stray true
--      would come back into force on a later limit nobody chose to let run.
-- (598 had no CHECK because one could not see the scope rows; this fact is on the row, so now one can.)
--
-- Additive: no new grant (the table's grants cover a new column). Production: apply BEFORE the code that reads it — code
-- ahead of it reads every narrowable member as limited with no levels (fails closed, but takes Staff's teams away).

alter table public.organization_members
  add column if not exists limited_to_levels boolean not null default false;

update public.organization_members m
   set limited_to_levels = true
 where m.limited_to_levels = false
   and m.role not in ('owner', 'admin', 'treasurer')
   and exists (select 1 from public.org_member_rep_group_scopes s where s.member_id = m.id);

alter table public.organization_members
  drop constraint if exists organization_members_unscoped_roles_never_limited;
alter table public.organization_members
  add constraint organization_members_unscoped_roles_never_limited
  check (not (limited_to_levels and role in ('owner', 'admin', 'treasurer')));

alter table public.organization_members
  drop constraint if exists organization_members_runs_only_when_limited;
alter table public.organization_members
  add constraint organization_members_runs_only_when_limited
  check (limited_to_levels or not runs_rep_groups);

comment on column public.organization_members.limited_to_levels is
  'Team Structure Stage 3a: the club limited this member to some levels (org_member_rep_group_scopes), possibly none. Read with the rows: limited = this OR any row exists. Never true for owner, admin or treasurer.';
