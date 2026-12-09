-- 621_a_sealed_record_remembers_what_was_public.sql
--
-- Club Website Stage 8 follow-ups, walk §645 call 1 (owner 2026-12-08: "A: follow the public settings when read"; then
-- "A" for a deleted tournament: its record keeps showing what was public at the moment of deletion). Plan:
-- docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md.
--
-- A sealed record keeps every division and the app shows only the public ones, read from the tournament's live settings
-- (lib/sealed-record-public.ts). Deleting the tournament takes those settings with it, so the database notes the public
-- divisions on the record just before the delete:
--   * public_division_ids_at_delete: the divisions published while the Standings switch was on; an empty list when
--     Standings was off. NULL = the tournament still exists (read it live), or was deleted before this migration (the
--     record shows whole, as it did then; production held no sealed record).
--
-- A trigger, not the delete route: a tournament is also removed by other paths and by an organization's cascade. BEFORE
-- DELETE, so the divisions (removed by cascade) are still there. SECURITY DEFINER so the note is written whoever deletes (the
-- app's delete uses the service role; anon and authenticated hold nothing on tournament_archives, mig 310). The column is outside mig 618's permanent-record
-- trigger (champions, final_snapshot, integrity_hash), so this write is allowed.
--
-- ⚠ The "public" rule is spelled twice: here, and publicDivisionsNow() in lib/sealed-record-public.ts. Change one,
-- change both.
--
-- Adds one nullable column to an existing table (its grants carry over). Idempotent.

alter table public.tournament_archives
  add column if not exists public_division_ids_at_delete uuid[];

comment on column public.tournament_archives.public_division_ids_at_delete is
  'The divisions that were public when the source tournament was deleted (mig 621). NULL while the tournament exists (read its settings live), or deleted before mig 621.';

create or replace function public.tournament_archive_notes_what_was_public()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.tournament_archives
     set public_division_ids_at_delete = case
           when old.public_hidden_pages ? 'standings' then '{}'::uuid[]
           else array(
             select d.id from public.divisions d
              where d.tournament_id = old.id and d.schedule_visibility = 'published')
         end
   where tournament_id = old.id;
  return old;
end;
$$;

revoke all on function public.tournament_archive_notes_what_was_public() from public, anon, authenticated;

drop trigger if exists tournament_archive_notes_what_was_public on public.tournaments;
create trigger tournament_archive_notes_what_was_public
  before delete on public.tournaments
  for each row execute function public.tournament_archive_notes_what_was_public();
