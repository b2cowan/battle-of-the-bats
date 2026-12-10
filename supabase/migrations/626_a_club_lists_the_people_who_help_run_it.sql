-- 626 · A club lists the people who help run it (Board Ready Stage 3, Session 1, 2026-12-09).
--
-- Plan of record: docs/projects/active/BOARD_READY_PLAN.md §5 Stage 3 (rulings 1–18 of 2026-12-09) and the build prompt
-- docs/projects/active/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_BUILD_PROMPT.md, Session 1. /legal:
-- docs/agents/legal/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md. Words: docs/agents/brand/BOARD_READY_STAGE3_PEOPLE_WORDS.md.
--
-- ⚠ NAMES. `org_people` is ALREADY the Families guardian record (Club Tier Stage 5). The People place's tables are `club_helper*`
--   so the two can never be read for each other. The customer word is "People"; "helper" is an internal name only.
--
--   1 · club_helpers: one row per person who helps run the club. Most rows are made by the app's sync from seats the club already
--       has (board and staff member seats, the Volunteer seat, rep staff seats and their open invitations, house-league coaches);
--       the rest are added by hand or from a spreadsheet. ONE PERSON ON A FACT (ruling 1): the same account (user_id) or the same
--       email (email, trimmed and lower-cased) is one row; both are unique per club. A close name is only a question (Duplicates).
--       Joining two rows is NON-DESTRUCTIVE so Undo is exact: the joined row keeps everything and points at the row it was joined
--       into (joined_into); Undo clears the pointer. Every read resolves a joined row to the row it was joined into.
--       Nothing deletes a row by itself: when its last role ends, the person is "Not helping now" (worked out from the roles).
--   2 · club_helper_roles: one row per role a person holds or held. `source` says where it came from:
--         member       an organization_members seat (seat = the org role key)                source_key = organization_members.id
--         rep_seat     an accepted rep staff seat (seat = head_coach | assistant_coach)      source_key = rep_team_staff_memberships.id
--         rep_invite   an open rep staff invitation, shown "Invited"                          source_key = assistant_invite_tokens.id
--         league_coach a house-league coach row (seat = league_coach)                         source_key = league_team_coaches.id
--         club         a role the club added (role_name_id), with an optional place and an optional end with the season
--       A sourced role is a SAVED COPY: role_label / team_label / season_label / title are refreshed by the sync while the source is
--       live and kept as they were once it ends (a member removal deletes its row; the copy is what lets "Ended Oct 15, 2026" and
--       the file clock outlive it). ended_at is the role's end: the source's own date where it has one (revoked_at, removed_at,
--       the season's finished_at), otherwise the moment the sync first saw it gone. A role that comes back (a new season's coach
--       row) is a NEW role on the same person.
--   3 · club_helper_role_names: the club's own role names ("Bench helper", "Umpire"), offered in a list with "＋ New role".
--   4 · club_helper_match_rejections: the "Not the same person" answers, ordered pair, as org_person_match_rejections does.
--   5 · club_people_settings: one row per club — due-soon window (30/60/90 days), Send reminders, and the saved-file clock. Used
--       from Session 2 on; made now so the card's defaults have one home.
--
-- RLS on, no policies, nothing to anon/authenticated; granted to service_role only. The API routes check People access.
-- The platform module matrix may now name module_people (plan entitlement on League Plus, Club, Club Large in lib/plan-config.ts).
-- No function, trigger, policy or data write: nothing here the drift check cannot see. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

-- ── 1 · The person ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_helpers (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  -- The account, once there is one. SET NULL if the account is deleted: the club's record stays.
  user_id         uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- Where reminders go (Session 3). Trimmed, lower-cased. For anyone under 18, a parent's email (the Add a person hint).
  email           text NOT NULL CHECK (email = lower(btrim(email)) AND email <> '' AND char_length(email) <= 254),
  first_name      text NOT NULL DEFAULT '' CHECK (char_length(first_name) <= 80),
  last_name       text NOT NULL DEFAULT '' CHECK (char_length(last_name) <= 80),
  -- Duplicates: this row was joined into another (ruling 1). Undo clears all three.
  joined_into     uuid REFERENCES public.club_helpers(id) ON DELETE SET NULL,
  joined_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  joined_at       timestamptz,
  -- "Send {name} reminders" (ruling 10): off when the person asks.
  reminders_on    boolean NOT NULL DEFAULT true,
  -- Who added the person by hand or from a file; null for a row the sync made from a seat.
  created_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  added_by_name   text CHECK (added_by_name IS NULL OR char_length(added_by_name) <= 120),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_helpers_not_joined_into_itself CHECK (joined_into IS NULL OR joined_into <> id),
  -- A joined row has its date. Not the reverse: deleting the row it was joined into clears joined_into (SET NULL) and leaves
  -- the date, which must not block that delete.
  CONSTRAINT club_helpers_join_shape CHECK (joined_into IS NULL OR joined_at IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS club_helpers_org_email_key ON public.club_helpers (org_id, email);
CREATE UNIQUE INDEX IF NOT EXISTS club_helpers_org_user_key ON public.club_helpers (org_id, user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_helpers_joined_into_idx ON public.club_helpers (joined_into) WHERE joined_into IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_helpers_user_idx ON public.club_helpers (user_id) WHERE user_id IS NOT NULL;

-- ── 3 · The club's own role names (before roles, which point at them) ───────────────────────────
CREATE TABLE IF NOT EXISTS public.club_helper_role_names (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name        text NOT NULL CHECK (btrim(name) = name AND name <> '' AND char_length(name) <= 60),
  created_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS club_helper_role_names_org_name_key ON public.club_helper_role_names (org_id, lower(name));

-- ── 2 · A person's roles ────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_helper_roles (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  helper_id        uuid NOT NULL REFERENCES public.club_helpers(id) ON DELETE CASCADE,
  source           text NOT NULL CHECK (source IN ('member', 'rep_seat', 'rep_invite', 'league_coach', 'club')),
  -- The source row's id as text; null only for a club-added role. Never a foreign key: the source can go and the copy stays.
  source_key       text,
  -- The seat, for "Needed by" (Session 2): an org role key (owner, admin, league_admin, league_registrar, treasurer, staff,
  -- official), head_coach | assistant_coach, or league_coach. Null for a club-added role.
  seat             text,
  -- A club-added role's name. RESTRICT: a name in use is not deleted.
  role_name_id     uuid REFERENCES public.club_helper_role_names(id) ON DELETE RESTRICT,
  -- The copy, as the product words it (refreshed while the source is live).
  role_label       text NOT NULL CHECK (char_length(role_label) <= 80),
  title            text CHECK (title IS NULL OR char_length(title) <= 80),
  team_label       text CHECK (team_label IS NULL OR char_length(team_label) <= 120),
  season_label     text CHECK (season_label IS NULL OR char_length(season_label) <= 120),
  -- Where (references only; SET NULL keeps the copy).
  rep_team_id      uuid REFERENCES public.rep_teams(id) ON DELETE SET NULL,
  league_team_id   uuid REFERENCES public.league_teams(id) ON DELETE SET NULL,
  league_season_id uuid REFERENCES public.league_seasons(id) ON DELETE SET NULL,
  -- A club-added house-league role that ends when its season finishes (ruling 16; the default there).
  ends_with_season boolean NOT NULL DEFAULT false,
  started_at       timestamptz NOT NULL DEFAULT now(),
  ended_at         timestamptz,
  ended_by         uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- The sync ended it (its seat went, its season finished), so the sync may bring it back. A role a person ended stays
  -- ended even after their account (ended_by) is gone.
  ended_by_sync    boolean NOT NULL DEFAULT false,
  created_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  added_by_name    text CHECK (added_by_name IS NULL OR char_length(added_by_name) <= 120),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_helper_roles_source_shape CHECK (
    (source = 'club' AND source_key IS NULL AND role_name_id IS NOT NULL AND seat IS NULL)
    OR (source <> 'club' AND source_key IS NOT NULL AND role_name_id IS NULL AND seat IS NOT NULL)),
  CONSTRAINT club_helper_roles_ends_after_start CHECK (ended_at IS NULL OR ended_at >= started_at)
);
-- One copy per source row, ever (a sync that runs twice changes nothing).
CREATE UNIQUE INDEX IF NOT EXISTS club_helper_roles_source_key ON public.club_helper_roles (org_id, source, source_key)
  WHERE source_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_helper_roles_helper_idx ON public.club_helper_roles (helper_id);
-- Every People read reads a club's roles, ended ones too (the person page keeps them), so the index is on org_id alone.
CREATE INDEX IF NOT EXISTS club_helper_roles_org_id_idx ON public.club_helper_roles (org_id);
CREATE INDEX IF NOT EXISTS club_helper_roles_role_name_idx ON public.club_helper_roles (role_name_id) WHERE role_name_id IS NOT NULL;

-- ── 4 · "Not the same person" ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_helper_match_rejections (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id       uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  helper_a_id  uuid NOT NULL REFERENCES public.club_helpers(id) ON DELETE CASCADE,
  helper_b_id  uuid NOT NULL REFERENCES public.club_helpers(id) ON DELETE CASCADE,
  rejected_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rejected_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_helper_match_rejections_ordered CHECK (helper_a_id < helper_b_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS club_helper_match_rejections_pair_key
  ON public.club_helper_match_rejections (org_id, helper_a_id, helper_b_id);
CREATE INDEX IF NOT EXISTS club_helper_match_rejections_b_idx ON public.club_helper_match_rejections (helper_b_id);

-- ── 5 · The People settings (the "People and documents" card, Session 2) ───────────────────────
CREATE TABLE IF NOT EXISTS public.club_people_settings (
  org_id          uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  due_soon_days   integer NOT NULL DEFAULT 60 CHECK (due_soon_days IN (30, 60, 90)),
  reminders_on    boolean NOT NULL DEFAULT true,
  -- How long a saved file is kept after the person stops helping (ruling 7): when they stop, 12 or 36 months, or until deleted.
  file_clock      text NOT NULL DEFAULT '12_months'
                  CHECK (file_clock IN ('when_stopped', '12_months', '36_months', 'until_deleted')),
  updated_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- ── The platform's published module matrix may name the new module ───────────────────────────────
ALTER TABLE public.platform_plan_module_entitlements DROP CONSTRAINT IF EXISTS platform_plan_module_entitlements_module_check;
ALTER TABLE public.platform_plan_module_entitlements ADD CONSTRAINT platform_plan_module_entitlements_module_check
  CHECK (module_key IN ('module_tournaments', 'module_communications', 'module_members', 'module_public_site',
    'module_house_league', 'module_accounting', 'module_rep_teams', 'module_families', 'module_sponsorships',
    'module_events', 'module_people'));

-- ── Grants ────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.club_helpers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_helpers FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_helpers TO service_role;

ALTER TABLE public.club_helper_role_names ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_helper_role_names FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_helper_role_names TO service_role;

ALTER TABLE public.club_helper_roles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_helper_roles FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_helper_roles TO service_role;

ALTER TABLE public.club_helper_match_rejections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_helper_match_rejections FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_helper_match_rejections TO service_role;

ALTER TABLE public.club_people_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_people_settings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_people_settings TO service_role;

COMMENT ON TABLE public.club_helpers IS
  'The People place''s person (Board Ready Stage 3, mig 626): everyone who helps run the club. NOT org_people (that is the Families guardian record). One row per account or email per club (ruling 1); joined_into marks a Duplicates join, undone by clearing it. Never deleted by itself. Server-only (service role).';
COMMENT ON TABLE public.club_helper_roles IS
  'A person''s role in People (mig 626): a saved copy of a seat (member, rep_seat, rep_invite, league_coach; source_key = the source row id) or a role the club added (club, role_name_id). ended_at set = an ended role; a person with no live role is Not helping now. Server-only.';
COMMENT ON TABLE public.club_helper_role_names IS
  'A club''s own People role names (mig 626, ruling 4), unique per club case-insensitively. Server-only.';
COMMENT ON TABLE public.club_helper_match_rejections IS
  'People Duplicates "Not the same person" answers (mig 626): an ordered pair (a < b) per club, never proposed again. Server-only.';
COMMENT ON TABLE public.club_people_settings IS
  'A club''s People and documents settings (mig 626, rulings 7 and 10): due_soon_days 30|60|90, reminders_on, file_clock. No row = the defaults. Server-only.';

COMMIT;
