-- 618_a_sealed_record_keeps_every_champion.sql
--
-- Club Website Stage 8 follow-ups, Session 1 (Phase A; rulings A1, A2, owner 2026-12-08). Plan:
-- docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md. /db shape review 2026-12-08.
--
-- The defect: sealing kept ONE winner for the whole tournament (the first FIN final in any division, a tie to the home
-- team), in winner_team_id / winner_team_name / runner_up_name. A tournament with several divisions or tiers lost every
-- other champion, permanently. Two finished production tournaments have two or more champions and must not be sealed
-- before this ships.
--
-- The fix: `champions`, every division's and tier's champion, written ONCE at seal by app/api/admin/seal-tournament from
-- lib/champions.ts (the live Champions page's own rule). NULL = a record sealed before this change: it keeps today's
-- two-name card, because its snapshot carries no bracket id or label to work the tiers out again. A new seal leaves the
-- three old winner columns empty, so there is one answer to "who won", not two.
--
-- Shape (jsonb array, one element per champion, division order then top tier first):
--   { divisionId, division, bracketId|null, tierLabel|null, isTopTier, championTeamId, champion, runnerUp|null,
--     championScore|null, runnerUpScore|null, byForfeit }
--
-- Permanent: a trigger refuses any change to champions, final_snapshot or integrity_hash after the insert (including
-- giving an old record a champions list). It is narrow on purpose: deleting a tournament or a team still blanks
-- tournament_id / winner_team_id through their ON DELETE SET NULL foreign keys, which are updates of other columns.
--
-- Adds one nullable column to an existing table (its grants carry over; nothing is granted to anon or authenticated).
-- Idempotent.

alter table public.tournament_archives
  add column if not exists champions jsonb;

alter table public.tournament_archives
  drop constraint if exists tournament_archives_champions_is_array;
alter table public.tournament_archives
  add constraint tournament_archives_champions_is_array
  check (champions is null or jsonb_typeof(champions) = 'array');

comment on column public.tournament_archives.champions is
  'Every division''s and tier''s champion, written once at seal (mig 618). NULL = sealed before mig 618: read winner_team_name / runner_up_name instead.';

create or replace function public.tournament_archive_stays_as_sealed()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.champions is distinct from old.champions
     or new.final_snapshot is distinct from old.final_snapshot
     or new.integrity_hash is distinct from old.integrity_hash then
    raise exception 'A sealed tournament record cannot be changed.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function public.tournament_archive_stays_as_sealed() from public, anon, authenticated;

drop trigger if exists tournament_archive_stays_as_sealed on public.tournament_archives;
create trigger tournament_archive_stays_as_sealed
  before update of champions, final_snapshot, integrity_hash on public.tournament_archives
  for each row execute function public.tournament_archive_stays_as_sealed();
