-- ---------------------------------------------------------------
-- 672 · Camps: an instructor line no longer needs the club's "is 18 or older" tick (owner 2026-12-22, Add an instructor or helper)
--
-- Applied to DEV 2026-12-22 at the owner's yes. NOT on production: apply it there AFTER 671 and BEFORE any promote carrying the
-- window without the tick (production does not hold `club_camp_staff` at all yet, so 671 and 672 go together).
--
-- The club's own "{Name} is 18 or older." box is gone: every account holder confirms 18 or older at sign-up, the instructor ticks
-- "I am 18 or older" again on accepting (`self_age_at`, unchanged), and People's Under 18 tick still keeps a young person to Helper.
-- Mig 671's shape rule demanded `club_age_at` on every instructor line; this keeps the rest of that rule (an instructor line holds
-- the address it was invited at) and drops the age stamp from it. The two columns stay, nothing is dropped or rewritten: lines
-- made before today keep the tick they hold, new lines leave both empty. No data write. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;
SET LOCAL lock_timeout = '15s';

ALTER TABLE public.club_camp_staff DROP CONSTRAINT IF EXISTS club_camp_staff_instructor_shape;
ALTER TABLE public.club_camp_staff ADD CONSTRAINT club_camp_staff_instructor_shape
  CHECK (kind = 'helper' OR email IS NOT NULL);

COMMENT ON COLUMN public.club_camp_staff.club_age_by IS 'No longer written (mig 672, 2026-12-22): who on the club ticked "is 18 or older" on a line added before then.';
COMMENT ON COLUMN public.club_camp_staff.club_age_at IS 'No longer written (mig 672, 2026-12-22): when the club ticked "is 18 or older" on a line added before then. Empty on every newer line.';

-- The table's own description still says the club's tick makes an instructor 18 or older (mig 671); say what is true now.
-- Re-runnable: the replaced words are only found the first time.
DO $$
BEGIN
  EXECUTE format('COMMENT ON TABLE public.club_camp_staff IS %L',
    replace(obj_description('public.club_camp_staff'::regclass, 'pg_class'),
      'club_age_at: the club''s tick',
      'club_age_at: the club''s tick on lines made before 2026-12-22, no longer written (mig 672)'));
END $$;

COMMIT;
