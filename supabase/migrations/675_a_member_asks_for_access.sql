-- 675_a_member_asks_for_access.sql
--
-- Club seats Stage 4, Session 4A (build prompt docs/projects/active/CLUB_SEATS_STAGE4_BUILD_PROMPT.md; owner rulings 1 to 4,
-- 2026-12-23; legal check docs/agents/legal/CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md MUSTs 1, 5, 6). A club member who meets a page
-- wall whose access can be switched on for them presses "Ask for access"; the ask waits on the Overview of the owners and of
-- everyone who manages members (one bell each) until the access is given or someone presses "Leave it".
--
-- WHAT CHANGES
--   org_access_asks (NEW, server-only): one row per member per switch asked for.
--     org_id    FK organizations ON DELETE CASCADE (the tenancy anchor; leads the primary key)
--     asked_by  the member who asked (FK auth.users ON DELETE CASCADE): an ask with no asker means nothing, so it goes with the
--               account; lib/account-close-plan.ts classifies it `delete-at-close` (an open ask must not keep reaching the
--               owners for a closed person). Remove member deletes the member's asks (lib/member-removal-server.ts).
--     access    the switch asked for: a fixed key from lib/access-asks.ts ASKABLE_ACCESS (the check below holds the same
--               list; tests/unit/club-seats-stage4a.test.ts pins the two together). No free text, no reason, no family data.
--     asked_at  when it last asked (asking again is allowed 7 days after: the route's conditional write)
--     left_at   set by "Leave it": the row stops showing anywhere and is kept only for the 7-day rule, then swept by the app
--               (on each ask and each Overview card read). Null while it waits.
--   Deleted when the access is given (the member route, in the same step as the change). Readers ALSO require that the asker
--   is still an active member and that the wall still applies to them, so a stale row never shows.
--   RLS on, no policies, nothing to anon/authenticated (mig 486's shape): only the server reads or writes it.
--
-- Visible to the drift check (a table), so no MANUAL_PROD_STEPS entry. Re-runnable.

begin;

set local lock_timeout = '15s';

create table if not exists public.org_access_asks (
  org_id    uuid not null references public.organizations(id) on delete cascade,
  asked_by  uuid not null references auth.users(id) on delete cascade,
  access    text not null,
  asked_at  timestamptz not null default now(),
  left_at   timestamptz,
  constraint org_access_asks_pkey primary key (org_id, asked_by, access),
  constraint org_access_asks_access_check check (access in (
    'module_families', 'module_accounting', 'module_members', 'module_sponsorships', 'module_rep_teams', 'module_house_league',
    'module_events', 'module_people', 'module_public_site', 'module_communications', 'fields_permits', 'module_tournaments'
  ))
);

alter table public.org_access_asks enable row level security;
revoke all on public.org_access_asks from anon, authenticated;
grant select, insert, update, delete on public.org_access_asks to service_role;

comment on table public.org_access_asks is
  'Club seats Stage 4 (mig 675): a club member asking for access to a page ("Ask for access"), one row per member per switch. Server-only. Deleted when the access is given, when the member is removed and when their account closes; readers also require an active member the wall still applies to. No free text.';
comment on column public.org_access_asks.left_at is
  'Set by "Leave it": the ask no longer shows anywhere; the row is kept only so the 7-day rule holds, then swept.';

commit;
