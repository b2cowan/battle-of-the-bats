-- 639 · A club keeps documents for the people who help run it (Board Ready Stage 3, Session 2, 2026-12-12).
--
-- Plan of record: docs/projects/active/BOARD_READY_PLAN.md §5 Stage 3 (rulings 4–9, 17, 18) and the build prompt
-- docs/projects/active/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_BUILD_PROMPT.md, Session 2. /legal:
-- docs/agents/legal/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md (B1 the person delete removes files; B3 the bucket is made
-- by a migration, no storage policy, listed in ORG_FILE_BUCKETS). Names follow 626: the tables are club_helper*, never org_*.
--
--   1 · club_document_types: the club's own list ("Vulnerable sector check", "First aid"). name, Lasts (months after received,
--       null = never), Needed by (keys, see below), Retire (retired_at: stops being needed, keeps what is held). No list of
--       allowed or banned documents: the name is whatever the club types.
--         needed_by keys:  'group:coaches' (every rep or house-league coach) · 'group:board' (the board seats) ·
--                          'seat:<role key>' (a seat by name: staff, official, ...) · 'name:<club_helper_role_names.id>'
--       The keys are text, not ids, so a seat or a group needs no table; a retired or removed role name simply matches nobody.
--   2 · club_helper_documents: one row per document a person holds. received_on, expires_on (null = never; defaults from the
--       type in the app, and may be set per document), who recorded it, and an OPTIONAL saved file (path, name, size, type, all
--       or none). Renewing adds the NEXT document and points the earlier one at it (superseded_by); the earlier file is deleted
--       30 days later (file_remove_after, read by the retention sweep, Session 4); the earlier dated record stays.
--       NO result field and NO note (/legal finding 5): the status comes from dates only.
--   3 · club_helper_file_removals: every saved file whose row goes (the document deleted, the file deleted by hand, the person
--       deleted) is queued here by a trigger and deleted from storage by the app; a failed removal stays queued and is shown to
--       staff, never swallowed (/legal B1). The pattern is club_form_storage_removals (mig 518).
--   4 · The bucket club-people-files: private, no storage policy, made here and not by hand (/legal B3). Paths start with
--       the club's id ({org}/{person}/{document}/...) so deleting the club finds them (lib/org-storage-purge.ts).
--
-- RLS on, no policies, nothing to anon/authenticated; service_role only. The API routes check People access, and the
-- Open-saved-files power on every file route. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

-- ── 1 · The club's document types ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_document_types (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name        text NOT NULL CHECK (name = btrim(name) AND name <> '' AND char_length(name) <= 80),
  -- Months after the date received; null = never expires ("Never expires").
  lasts_months integer CHECK (lasts_months IS NULL OR lasts_months BETWEEN 1 AND 600),
  needed_by   text[] NOT NULL DEFAULT '{}',
  retired_at  timestamptz,
  created_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
-- One name per club, whatever the case (a retired type keeps its name, so a name is never reused while the type is held).
CREATE UNIQUE INDEX IF NOT EXISTS club_document_types_name_key ON public.club_document_types (org_id, lower(name));
CREATE INDEX IF NOT EXISTS club_document_types_org_idx ON public.club_document_types (org_id);

-- ── 2 · A person's documents ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_helper_documents (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  -- The person; a deleted person takes every document with them (ruling 9). The type is never deleted (it is retired).
  helper_id        uuid NOT NULL REFERENCES public.club_helpers(id) ON DELETE CASCADE,
  type_id          uuid NOT NULL REFERENCES public.club_document_types(id) ON DELETE RESTRICT,
  received_on      date NOT NULL,
  -- null = never expires. Defaults from the type's Lasts in the app; a per-document date beats it (ruling 5).
  expires_on       date,
  recorded_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- The recorder's name as the club read it that day, so it outlives their account (ids only go in the audit log).
  recorded_by_name text CHECK (recorded_by_name IS NULL OR char_length(recorded_by_name) <= 120),
  -- The saved file is optional (ruling 6): all four, or none.
  file_path        text CHECK (file_path IS NULL OR char_length(file_path) <= 400),
  file_name        text CHECK (file_name IS NULL OR char_length(file_name) <= 200),
  file_size        integer CHECK (file_size IS NULL OR file_size BETWEEN 1 AND 10485760),
  file_type        text CHECK (file_type IS NULL OR char_length(file_type) <= 120),
  -- Renewing (ruling 6): the next document. The earlier file goes at file_remove_after (30 days on); the record stays.
  superseded_by    uuid REFERENCES public.club_helper_documents(id) ON DELETE SET NULL,
  file_remove_after timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_helper_documents_file_shape CHECK (
    (file_path IS NULL AND file_name IS NULL AND file_size IS NULL AND file_type IS NULL)
    OR (file_path IS NOT NULL AND file_name IS NOT NULL AND file_size IS NOT NULL AND file_type IS NOT NULL)),
  CONSTRAINT club_helper_documents_expires_after_received CHECK (expires_on IS NULL OR expires_on >= received_on),
  CONSTRAINT club_helper_documents_not_its_own_renewal CHECK (superseded_by IS NULL OR superseded_by <> id)
);
CREATE INDEX IF NOT EXISTS club_helper_documents_org_idx ON public.club_helper_documents (org_id);
CREATE INDEX IF NOT EXISTS club_helper_documents_helper_idx ON public.club_helper_documents (helper_id);
CREATE INDEX IF NOT EXISTS club_helper_documents_type_idx ON public.club_helper_documents (type_id);
-- The retention sweep reads "a file whose clock has run out".
CREATE INDEX IF NOT EXISTS club_helper_documents_remove_after_idx ON public.club_helper_documents (file_remove_after)
  WHERE file_remove_after IS NOT NULL AND file_path IS NOT NULL;

-- ── 3 · Stored files still to delete ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_helper_file_removals (
  path        text PRIMARY KEY,
  org_id      uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
-- The queue is drained one club at a time, oldest first: org first, then the date (check:index-coverage wants org_id leading).
CREATE INDEX IF NOT EXISTS club_helper_file_removals_org_created_idx ON public.club_helper_file_removals (org_id, created_at);

-- A document row going (deleted, or its person deleted), or its file taken off the row, queues the stored file. The
-- queue is not a foreign key: the document is gone by then.
CREATE OR REPLACE FUNCTION public.club_helper_document_file_gone()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.file_path IS NOT NULL THEN
      INSERT INTO club_helper_file_removals (path, org_id) VALUES (OLD.file_path, OLD.org_id) ON CONFLICT (path) DO NOTHING;
    END IF;
    RETURN OLD;
  END IF;
  IF OLD.file_path IS NOT NULL AND NEW.file_path IS DISTINCT FROM OLD.file_path THEN
    INSERT INTO club_helper_file_removals (path, org_id) VALUES (OLD.file_path, OLD.org_id) ON CONFLICT (path) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.club_helper_document_file_gone() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS club_helper_document_file_gone_trg ON public.club_helper_documents;
CREATE TRIGGER club_helper_document_file_gone_trg
  AFTER DELETE OR UPDATE OF file_path ON public.club_helper_documents
  FOR EACH ROW EXECUTE FUNCTION public.club_helper_document_file_gone();

-- ── 4 · The bucket ──────────────────────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('club-people-files', 'club-people-files', false, 10485760,
        ARRAY['application/pdf', 'image/jpeg', 'image/png',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
ON CONFLICT (id) DO NOTHING;
-- No storage policies: the server reads and writes it with the service role, and every link it hands out is signed for one
-- hour AFTER the open is written on the owner's Audit log (no line, no link). Paths start with the club's id.

-- ── Grants ────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.club_document_types ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_document_types FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_document_types TO service_role;

ALTER TABLE public.club_helper_documents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_helper_documents FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_helper_documents TO service_role;

ALTER TABLE public.club_helper_file_removals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_helper_file_removals FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_helper_file_removals TO service_role;

COMMENT ON TABLE public.club_document_types IS
  'A club''s own document types for the people who help (mig 639, ruling 5): name, lasts_months (null = never), needed_by keys (group:coaches | group:board | seat:<role> | name:<role name id>), retired_at (stops being needed, keeps what is held). Server-only.';
COMMENT ON TABLE public.club_helper_documents IS
  'A document a person holds (mig 639): received_on, expires_on (null = never), recorded_by, an optional saved file (all four file columns or none) in club-people-files. No result field and no note, by /legal. superseded_by = renewed; the earlier file goes at file_remove_after. Deleting a person deletes these. Server-only.';
COMMENT ON TABLE public.club_helper_file_removals IS
  'Stored People files still to delete from club-people-files (mig 639): queued by a trigger when a document row or its file goes; the app deletes the object and the row; a failure stays queued and is shown to staff. Server-only.';

COMMIT;
