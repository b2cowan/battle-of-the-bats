-- 636_a_club_can_take_a_sealed_record_off_its_site.sql
--
-- Club Website Stage 8 follow-ups, Phase E (owner rulings E1-E4, 2026-12-09; build go 2026-12-12). Plan:
-- docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md, section Phase E. /db shape review 2026-12-12.
--
-- A club can take a sealed record off its public site, and put it back. Off the site = the record's page answers
-- "not found", it leaves the Past tournaments list, and it no longer counts toward the Tournaments tab showing
-- (lib/sealed-record-public.ts, the one rule). It is a HIDE, never an erase: the sealed copy, its champions and its
-- hash are untouched, which is why mig 618's permanent-record trigger (champions, final_snapshot, integrity_hash) needs
-- no change and these two columns switch freely.
--
--   * taken_off_site_at: when the club took it off; NULL = on the site (every existing record stays on it).
--   * taken_off_by: who did. ON DELETE SET NULL, deliberately NOT like sealed_by (NO ACTION, which keeps the account):
--     pressing "Take off our site" once must never make a person's account undeletable. So it is not in
--     ACCOUNT_RECORD_LINKS (lib/member-account-keep.ts), and no guard refuses the blanking.
--   * One-way CHECK: a "who" never stands without a "when". The other way round is legitimate (the account was deleted).
--
-- No index: tournament_archives_org_season already leads with org_id, and a club holds a handful of records.
-- Adds two nullable columns to an existing table (its grants carry over; anon and authenticated hold nothing on it,
-- mig 310). Idempotent.

alter table public.tournament_archives
  add column if not exists taken_off_site_at timestamptz,
  add column if not exists taken_off_by uuid;

alter table public.tournament_archives
  drop constraint if exists tournament_archives_taken_off_by_fkey;
alter table public.tournament_archives
  add constraint tournament_archives_taken_off_by_fkey
  foreign key (taken_off_by) references auth.users(id) on delete set null;

alter table public.tournament_archives
  drop constraint if exists tournament_archives_taken_off_who_needs_when;
alter table public.tournament_archives
  add constraint tournament_archives_taken_off_who_needs_when
  check (taken_off_by is null or taken_off_site_at is not null);

comment on column public.tournament_archives.taken_off_site_at is
  'When the club took this sealed record off its public site (mig 636). NULL = on the site. A hide, not an erase: the club can put it back.';
comment on column public.tournament_archives.taken_off_by is
  'Who took the record off the site (mig 636). Blanked when the account is deleted (ON DELETE SET NULL), unlike sealed_by.';
