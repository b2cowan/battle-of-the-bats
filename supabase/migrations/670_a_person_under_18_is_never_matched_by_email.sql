-- ---------------------------------------------------------------
-- 670 · People: a person under 18 is never matched by email (docs/projects/active/PEOPLE_UNDER_18_PLAN.md, `/legal` H1)
--
-- Applied to DEV 2026-12-21 at the owner's yes. NOT on production: apply it there BEFORE any promote carrying the People under-18 code
-- (every People read selects the new columns).
--
-- People keeps one row per email per club and matches, merges and joins a seat by that email. A teen filed under a parent's
-- email therefore became the parent's row. This gives a row an `under_18` tick and moves a teen's reminder address to its own
-- column, `parent_email`, leaving `email` EMPTY for a teen. Everything that matches by email reads `email` only, so a teen
-- cannot be matched by a path that was missed. The unique index on (org_id, email) is untouched (several empty emails never
-- collide), so the import's "upsert on org_id,email" keeps working.
--
-- Production holds no People rows (counted 2026-12-21: 0 clubs, 0 people), so no existing row changes. No data write.
-- Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

ALTER TABLE public.club_helpers ADD COLUMN IF NOT EXISTS under_18 boolean NOT NULL DEFAULT false;
-- A teen's reminder address (a parent's), optional. Only a teen has one.
ALTER TABLE public.club_helpers ADD COLUMN IF NOT EXISTS parent_email text;

ALTER TABLE public.club_helpers ALTER COLUMN email DROP NOT NULL;

ALTER TABLE public.club_helpers DROP CONSTRAINT IF EXISTS club_helpers_parent_email_shape;
ALTER TABLE public.club_helpers ADD CONSTRAINT club_helpers_parent_email_shape
  CHECK (parent_email IS NULL OR (under_18 AND parent_email = lower(btrim(parent_email)) AND parent_email <> '' AND char_length(parent_email) <= 254));

-- An adult has an address of their own; a teen has none, no account and no join (never matched by email).
ALTER TABLE public.club_helpers DROP CONSTRAINT IF EXISTS club_helpers_under_18_shape;
ALTER TABLE public.club_helpers ADD CONSTRAINT club_helpers_under_18_shape
  CHECK (
    (under_18 AND email IS NULL AND user_id IS NULL AND joined_into IS NULL)
    OR (NOT under_18 AND email IS NOT NULL AND parent_email IS NULL)
  );

COMMIT;
