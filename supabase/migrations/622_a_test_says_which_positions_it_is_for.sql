-- 622: a test or skill says which positions it is for (owner, 2026-12-08).
--
-- Why: catching tests were listed as "not yet recorded" on players who do not catch. The list holds
-- position codes from the team's sport; EMPTY means everyone, which is what every existing row gets.
-- It only decides what counts as missing and who a team count is out of — it never blocks recording.

ALTER TABLE public.rep_team_measurable_types
  ADD COLUMN IF NOT EXISTS for_positions text[] NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.rep_team_measurable_types.for_positions IS
  'Position codes this metric is for; empty = everyone. Decides what counts as missing, never who may be recorded.';
