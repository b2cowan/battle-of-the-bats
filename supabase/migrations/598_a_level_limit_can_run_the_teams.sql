-- 598 · A LEVEL LIMIT CAN RUN THE TEAMS (Team Structure Stage 2a; plan §7 rulings j and m, AD-2; the /db call of
-- 2026-12-04 in TEAM_STRUCTURE_STAGE2A_BUILD_PROMPT.md).
--
-- Until now a row in org_member_rep_group_scopes meant "limited to these levels, and reads only". A club's VP of Select
-- needs to change Select's teams (details, seasons, coaches, tryouts, documents) without being handed the whole club. That
-- is one fact about the PERSON, set in Manage member, covering every level they are limited to (drawing tab 4 note 2):
--
--   organization_members.runs_rep_groups — true = "Run the teams", false = "Look only".
--
-- Why a column on the member, not one on each scope row: the ruling is one choice per person; a flag per level would let
-- two of a person's levels disagree, which nobody ruled.
--
-- Why no CHECK: the fact only counts for a member who HAS scope rows and whose role a limit can narrow (never owner,
-- admin or treasurer, lib/member-access.ts GROUP_UNSCOPED_ROLES). A CHECK can't see the scope rows, and tying it to
-- `role` (which has no CHECK of its own) would refuse any role change that forgot to clear it. The code decides it in one
-- place (lib/api-auth.ts getAuthContextWithRole): ignored unless limited, and a failed read is "Look only". The member
-- PATCH clears it whenever the limit is cleared or the role moves to one that is never limited.
--
-- Default false: every existing limit stays Look only, so nobody silently gains the right to change anything
-- (production: 0 limit rows on 2026-12-04; dev: one, the walk login). Additive only: no row changes, no new grant (the
-- table's existing grants cover a new column).

alter table public.organization_members
  add column if not exists runs_rep_groups boolean not null default false;

comment on column public.organization_members.runs_rep_groups is
  'Team Structure Stage 2a: a member limited to some levels (org_member_rep_group_scopes) RUNS those levels'' teams (true) or only looks (false). Ignored for an unlimited member and for owner, admin and treasurer.';
