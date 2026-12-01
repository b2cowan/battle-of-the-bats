-- 575_a_season_adds_time_of_its_own.sql
--
-- Scheduling, end to end, Stage 6 (plan docs/projects/active/SCHEDULING_END_TO_END_PLAN.md §5 Stage 6, rulings S6·1–S6·9 of
-- 2026-11-30; /dba Finding #62, 2026-11-30). A house league season adds time of its own (a school field the league books
-- itself): a club schedule, final when it is added, with no permit, held by house league — the ONE model of time
-- (CLUB_PERMITS_AND_SCHEDULER_PLAN.md line 219), so the club calendar, the clash pool, the builder and Find the time see the
-- field with no change. This marks which season it belongs to, and the Venue library refuses a second venue of one name.
--
-- WHAT CHANGES:
--   1. club_schedules.league_season_id (new, null) → league_seasons(id) ON DELETE CASCADE. Null = the club's time, as every
--      row today. Set = that season's own time: House league's time, Generate games, Practice time, the open times list and
--      the Overview count it for THAT season only (S6·2); the final send rings no bell and clears no ask for it (S6·6).
--      ⚖ ON DELETE CASCADE, never SET NULL (Finding #62: SET NULL would turn a season's own time into the club's). The only
--      app delete is a DRAFT season with no teams, games, registrations, emails or book (deleteDraftLeagueSeason), the
--      start-from rollback of a season just made, the preview club's clear (mig 540) and the org's own cascade: in each the
--      season's own time has nobody else to belong to. Everything under a schedule already cascades from it (its blocks,
--      dates off, slots and their programs, uses, events, sends, replies, hand backs, rates, trades).
--      Partial index where set (the season's reads and the FK's delete).
--   2. CHECK club_schedules_season_own_shape: a season's own schedule is never a part of another, never in review, never
--      started from a permit and never billed (it is house league's own, outside the club's money).
--   3. Trigger club_schedules_season_check (BEFORE INSERT OR UPDATE): the season is this club's; the mark never changes
--      after the insert (time never moves between the club and a season, or between seasons); and no part is added to a
--      season's own schedule (a part carries no mark of its own, so it would read as the club's time).
--   4. Trigger org_time_blocks_season_no_permit (BEFORE INSERT OR UPDATE on org_time_blocks): a row of hours on a season's
--      own schedule names no permit (from_permit_id null) — own time is "typed by hand", the shape the CHECK
--      org_time_blocks_one_owner already allows.
--   5. Unique index org_venues_name_once on (org_id, lower(btrim(name))) — S6·5: the Venue library refuses a second venue
--      with the same name, archived ones included (restore it instead). Counted before writing: 0 duplicate names on dev
--      and on production (2026-11-30, counts only). The route words the refusal; this is the floor under a race.
-- All functions pin search_path to public, pg_temp (Finding #57) and are revoked from public, anon and authenticated.
-- Re-runnable.

-- ── 1. The mark ─────────────────────────────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.club_schedules ADD COLUMN IF NOT EXISTS league_season_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'club_schedules_league_season_id_fkey') THEN
    ALTER TABLE public.club_schedules
      ADD CONSTRAINT club_schedules_league_season_id_fkey
      FOREIGN KEY (league_season_id) REFERENCES public.league_seasons(id) ON DELETE CASCADE;
  END IF;
  -- ── 2. The shape of a season's own schedule ──
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'club_schedules_season_own_shape') THEN
    ALTER TABLE public.club_schedules
      ADD CONSTRAINT club_schedules_season_own_shape
      CHECK (league_season_id IS NULL OR (
        part_of_schedule_id IS NULL AND state <> 'in_review' AND started_from_permit_id IS NULL AND bill_plan IS NULL
      ));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS club_schedules_league_season_idx
  ON public.club_schedules (league_season_id) WHERE league_season_id IS NOT NULL;

COMMENT ON COLUMN public.club_schedules.league_season_id IS
  'Set = this schedule is that house league season''s OWN time (Scheduling end to end Stage 6, S6·2): added from House league''s time, final when added, no permit, held by house league; counted for that season only, and its final send rings no bell and clears no ask. Null = the club''s time. Never changes after the insert; never a part, never in review, never billed. ON DELETE CASCADE (never SET NULL, which would make it the club''s).';

-- ── 3. The season is this club's, the mark stays, and no part joins it ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.club_schedules_season_check()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_parent_season uuid;
BEGIN
  IF tg_op = 'UPDATE' AND new.league_season_id IS DISTINCT FROM old.league_season_id THEN
    RAISE EXCEPTION 'schedule_season: time stays with the season that added it';
  END IF;
  IF new.league_season_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM league_seasons s WHERE s.id = new.league_season_id AND s.org_id = new.org_id) THEN
    RAISE EXCEPTION 'schedule_season: the season is not this club''s';
  END IF;
  IF tg_op = 'INSERT' AND new.part_of_schedule_id IS NOT NULL THEN
    SELECT p.league_season_id INTO v_parent_season FROM club_schedules p WHERE p.id = new.part_of_schedule_id;
    IF v_parent_season IS NOT NULL THEN
      RAISE EXCEPTION 'schedule_season: time is not added to a season''s own schedule as a part';
    END IF;
  END IF;
  RETURN new;
END;
$function$;

DROP TRIGGER IF EXISTS club_schedules_season_check ON public.club_schedules;
CREATE TRIGGER club_schedules_season_check
  BEFORE INSERT OR UPDATE OF league_season_id, org_id, part_of_schedule_id ON public.club_schedules
  FOR EACH ROW EXECUTE FUNCTION public.club_schedules_season_check();

REVOKE ALL ON FUNCTION public.club_schedules_season_check() FROM public, anon, authenticated;

-- ── 4. A season's own hours name no permit ──────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.org_time_blocks_season_no_permit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF new.schedule_id IS NOT NULL AND new.from_permit_id IS NOT NULL
     AND EXISTS (SELECT 1 FROM club_schedules c WHERE c.id = new.schedule_id AND c.league_season_id IS NOT NULL) THEN
    RAISE EXCEPTION 'schedule_season: a season''s own time names no permit';
  END IF;
  RETURN new;
END;
$function$;

DROP TRIGGER IF EXISTS org_time_blocks_season_no_permit ON public.org_time_blocks;
CREATE TRIGGER org_time_blocks_season_no_permit
  BEFORE INSERT OR UPDATE OF schedule_id, from_permit_id ON public.org_time_blocks
  FOR EACH ROW EXECUTE FUNCTION public.org_time_blocks_season_no_permit();

REVOKE ALL ON FUNCTION public.org_time_blocks_season_no_permit() FROM public, anon, authenticated;

-- ── 5. One venue per name ───────────────────────────────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX IF NOT EXISTS org_venues_name_once
  ON public.org_venues (org_id, lower(btrim(name)));
