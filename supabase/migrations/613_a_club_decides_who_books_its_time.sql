-- 613 · A club decides whether coaches and house league may book club time it hasn't given them (Scheduling simplicity pass,
-- Session A, stage 2, 2026-12-07).
--
-- Plan of record: docs/projects/active/SCHEDULING_SIMPLICITY_PASS_PLAN.md §6 ask 2 (one rule for a coach and a league admin, told
-- by default, refused by one club-wide switch) and the build prompt docs/projects/active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md,
-- Session A "What to build" §1. Replaces rep home games rulings 3, 4 and 9 (SCHEDULING_END_TO_END_PLAN.md Stage 8), which sized
-- this as "one new club column for Warn/Refuse (default warn), club-wide"; the pass widens it to house league's games and practices
-- added by hand. /dba 2026-12-07: a club-wide setting beside the club's other booleans; no SQL function repeats the refusal (pg_proc
-- read on dev: only org_venue_facility_parts_booked mentions both, and it refuses nothing), so no RLS, trigger or function reads it;
-- the existing club_schedule_slots indexes (org_id, starts_at) and (org_venue_id) serve the "given" read.
--
--   organizations.is_club_time_open
--     true (the default) = a coach (games, practices, tryout days) or a league admin (games and practices by hand) may book on the
--       club's time, that is a field and the hours a permit holds on the dates it runs, when the club has not given that time to
--       them on a final schedule. They are told it isn't theirs.
--     false = the same booking is refused, by the save route on the server. Outside a permit's hours, or on its date off, nothing
--       is ever refused. The club's owner and admins are never checked. House league's own blocks of time ("Add your own time")
--       stay refused on the club's time whatever this says.
--   Changed by the owner or an admin from Organization › Settings (its own small route; written to org_audit_log as
--   club_time_open_on / club_time_open_off).
--
-- Schema-visible: refresh:snapshots records it. No data step.

alter table public.organizations
  add column if not exists is_club_time_open boolean not null default true;

comment on column public.organizations.is_club_time_open is
  'true (default): coaches and house league may book club time (a permitted field, inside its hours) not given to them on a final '
  'club schedule, and are told it is not theirs. false: that booking is refused by the server. Owners and admins are never checked. '
  'Scheduling simplicity pass, Session A (mig 613).';
