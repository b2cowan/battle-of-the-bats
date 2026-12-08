-- Mig 609 and 611 checks (Club Website Stage 8, Session 8A). Runs on DEV only and leaves nothing behind (ROLLBACK).
--   node scripts/apply-migration-api.mjs tests/sql/club-trophies-checks-fixture.sql
-- Each DO block raises 'FAIL …' when a rule does not hold; a clean run prints nothing but success.
BEGIN;

CREATE TEMP TABLE t_org ON COMMIT DROP AS SELECT id FROM public.organizations ORDER BY created_at LIMIT 1;

-- 1 · A typed row with a plain finish saves; finish_text stays empty.
INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source)
SELECT id, 2026, 'Milton Bats U13 AA', 'Halton Fall Classic', 'tournament', 'champions', 'typed' FROM t_org;

-- 2 · finish_text is required for another finish, and refused for the rest.
DO $$ BEGIN
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source)
    SELECT id, 2026, 'T', 'E', 'tournament', 'other', 'typed' FROM t_org;
    RAISE EXCEPTION 'FAIL 2a: another finish saved without its words';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, finish_text, source)
    SELECT id, 2026, 'T', 'E', 'tournament', 'second', 'Semi-finalist', 'typed' FROM t_org;
    RAISE EXCEPTION 'FAIL 2b: a plain finish saved with words';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 3 · event_level is one of the six.
DO $$ BEGIN
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source)
    SELECT id, 2026, 'T', 'E', 'state', 'champions', 'typed' FROM t_org;
    RAISE EXCEPTION 'FAIL 3: an unknown event level saved';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 4 · A typed row reads no fact.
DO $$ BEGIN
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, fact_seen)
    SELECT id, 2026, 'T', 'E', 'tournament', 'champions', 'typed', '{"x":1}'::jsonb FROM t_org;
    RAISE EXCEPTION 'FAIL 4: a typed row kept a fact';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 5 · Hidden needs its reason and its time; on_site has neither.
DO $$ BEGIN
  BEGIN
    UPDATE public.club_trophies SET state = 'hidden' WHERE team_name = 'Milton Bats U13 AA' AND event_name = 'Halton Fall Classic';
    RAISE EXCEPTION 'FAIL 5: hidden without a reason';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
UPDATE public.club_trophies SET state = 'hidden', hidden_reason = 'Wrong year', hidden_at = now()
 WHERE team_name = 'Milton Bats U13 AA' AND event_name = 'Halton Fall Classic';

-- 6 · The club and the source never move.
DO $$ BEGIN
  BEGIN
    UPDATE public.club_trophies SET source = 'import' WHERE team_name = 'Milton Bats U13 AA' AND event_name = 'Halton Fall Classic';
    RAISE EXCEPTION 'FAIL 6: the source moved';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 6b · Nor does the club: a row never moves to another club. (A CHECK and the trigger both fire before any reference check,
--      so a made-up id is enough to prove each rule.)
DO $$ BEGIN
  BEGIN
    UPDATE public.club_trophies SET org_id = gen_random_uuid() WHERE team_name = 'Milton Bats U13 AA' AND event_name = 'Halton Fall Classic';
    RAISE EXCEPTION 'FAIL 6b: the club moved';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 8 · A source id fits only its own source (8B's rows), and the product's own results keep what they read.
DO $$ BEGIN
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, source_division_id)
    SELECT id, 2026, 'T', 'E', 'tournament', 'champions', 'typed', gen_random_uuid() FROM t_org;
    RAISE EXCEPTION 'FAIL 8a: a typed row pointed at a division';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, source_event_id)
    SELECT id, 2026, 'T', 'E', 'tournament', 'champions', 'import', gen_random_uuid() FROM t_org;
    RAISE EXCEPTION 'FAIL 8d: an imported row pointed at a team event';
  EXCEPTION WHEN check_violation THEN NULL; END;
  -- mig 614: a typed row may point at a team event. The made-up id gets PAST the check and stops at the foreign key.
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, source_event_id)
    SELECT id, 2026, 'T', 'E', 'tournament', 'champions', 'typed', gen_random_uuid() FROM t_org;
    RAISE EXCEPTION 'FAIL 8e: a made-up team event was accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL; END;
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, source_event_id, fact_seen)
    SELECT id, 2026, 'T', 'E', 'tournament', 'champions', 'our_tournament', gen_random_uuid(), '{"x":1}'::jsonb FROM t_org;
    RAISE EXCEPTION 'FAIL 8b: our own tournament pointed at a team event';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source)
    SELECT id, 2026, 'T', 'E', 'house_league', 'champions', 'house_league' FROM t_org;
    RAISE EXCEPTION 'FAIL 8c: a house league result saved without what it read';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 9 · Who hid it comes with when.
INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source)
SELECT id, 2025, 'Milton Bats U11 A', 'Spring Opener', 'tournament', 'second', 'typed' FROM t_org;
DO $$ BEGIN
  BEGIN
    UPDATE public.club_trophies SET hidden_by = gen_random_uuid() WHERE team_name = 'Milton Bats U11 A' AND event_name = 'Spring Opener';
    RAISE EXCEPTION 'FAIL 9: who hid it saved without when';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 10 · The day it was won (mig 611): optional, and within a calendar year either side of the year.
INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, won_on)
SELECT id, 2026, 'T', 'Winter Cup', 'tournament', 'champions', 'typed', DATE '2025-12-20' FROM t_org;
INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, won_on)
SELECT id, 2024, 'T', 'Late Cup', 'tournament', 'champions', 'typed', DATE '2025-12-31' FROM t_org;
DO $$ BEGIN
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, won_on)
    SELECT id, 2026, 'T', 'E', 'tournament', 'champions', 'typed', DATE '2024-08-01' FROM t_org;
    RAISE EXCEPTION 'FAIL 10: a day two years from its year saved';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    INSERT INTO public.club_trophies (org_id, year, team_name, event_name, event_level, finish, source, won_on)
    SELECT id, 2024, 'T', 'E', 'tournament', 'champions', 'typed', DATE '2026-01-01' FROM t_org;
    RAISE EXCEPTION 'FAIL 10b: a day two years after its year saved';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- 7 · Nothing reaches anon or authenticated.
DO $$ BEGIN
  IF has_table_privilege('anon', 'public.club_trophies', 'SELECT') OR has_table_privilege('authenticated', 'public.club_trophies', 'SELECT') THEN
    RAISE EXCEPTION 'FAIL 7: the browser can read club_trophies';
  END IF;
  IF NOT has_table_privilege('service_role', 'public.club_trophies', 'DELETE') THEN
    RAISE EXCEPTION 'FAIL 7b: the server cannot delete';
  END IF;
  IF has_function_privilege('anon', 'public.club_trophies_frozen()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL 7c: anon can run the trigger function';
  END IF;
END $$;

ROLLBACK;
