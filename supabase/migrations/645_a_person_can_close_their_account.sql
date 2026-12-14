-- 645 · Close my account, Stage 1 — the one table that records a closure
--
-- Plan of record: docs/projects/active/CLOSE_MY_ACCOUNT_PLAN.md §7 (the data model), §4 (the two moments), §2 rulings 2 and 6
-- (at once with 14 days to undo; closing ends a paid coach team's plan at renewal, and reopening runs "Keep my plan").
-- Build prompt: docs/projects/active/CLOSE_MY_ACCOUNT_STAGE1_BUILD_PROMPT.md item 1. The plan calls this "642"; 642 to 644 were
-- taken by other work first, so it is the next free number.
--
-- account_closures: ONE ROW PER CLOSE. Written by the close engine (Stage 2, lib/account-close.ts) BEFORE anything is changed,
-- so a close that fails part-way leaves a row the nightly wipe (Stage 6) can finish or the person can undo.
--   · user_id has NO foreign key: the row must outlive the account (a deleted account would otherwise take it, or blank it).
--   · state: closed (the 14 days, reversible) → reopened (undone by the emailed link) | wiped (day 14, for good).
--   · NO email, NO name, NO contact detail ever sits here. The undo link's token is stored only as a hash.
--   · snapshot (jsonb object): the previous status of every row the close suspended, revoked or removed, so undo restores
--     exactly that, and every paid coach team whose plan the close set not to renew (§6.2), so undo can run "Keep my plan".
--     Shape owned by lib/account-close-plan.ts (AccountClosureSnapshot). Cleared at wipe.
--   · Two additions to §7's list: reopened_at (the dated line "closed on, reopened on" needs the second date) and
--     final_email_at (the day-14 "closed for good" email was sent: a wipe that stops after it and resumes never sends twice).
--   · State changes are guarded by the engine, not here (a CHECK sees one row, not a transition): every move is a
--     conditional update (… WHERE id = $1 AND state = 'closed'), so undo and the wipe cannot both win.
-- One `closed` row per person at a time (partial unique index); a person may close, reopen and close again.
--
-- Additive; nothing reads it until Stage 2. RLS on, no policies, no grant to anon/authenticated: service role only (rule 7).

BEGIN;

CREATE TABLE IF NOT EXISTS public.account_closures (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL,
  state            text NOT NULL DEFAULT 'closed' CHECK (state IN ('closed', 'reopened', 'wiped')),
  closed_at        timestamptz NOT NULL DEFAULT now(),
  closed_via       text NOT NULL CHECK (closed_via IN ('app', 'web_request')),
  purge_after      timestamptz NOT NULL,
  undo_token_hash  text,
  snapshot         jsonb,
  reopened_at      timestamptz,
  final_email_at   timestamptz,
  wiped_at         timestamptz,
  end_state        text CHECK (end_state IN ('deleted', 'kept_as_who')),
  CONSTRAINT account_closures_purge_after_close CHECK (purge_after > closed_at),
  -- A snapshot is the whole AccountClosureSnapshot or nothing: an empty one would let undo "restore" nothing silently.
  CONSTRAINT account_closures_snapshot_shape CHECK (snapshot IS NULL OR (
    jsonb_typeof(snapshot) = 'object'
    AND coalesce(jsonb_typeof(snapshot -> 'rows'), '') = 'array'                -- a missing key is NULL, and a NULL CHECK passes
    AND coalesce(jsonb_typeof(snapshot -> 'plansSetNotToRenew'), '') = 'array'
  )),
  -- The shape follows the state. A reopened row KEEPS its token hash, so a second press of the link can say "already used".
  CONSTRAINT account_closures_state_shape CHECK (
    (state = 'closed'   AND snapshot IS NOT NULL AND undo_token_hash IS NOT NULL
                        AND reopened_at IS NULL AND wiped_at IS NULL AND end_state IS NULL)
 OR (state = 'reopened' AND reopened_at IS NOT NULL AND final_email_at IS NULL AND wiped_at IS NULL AND end_state IS NULL)
 OR (state = 'wiped'    AND wiped_at IS NOT NULL AND end_state IS NOT NULL AND snapshot IS NULL AND undo_token_hash IS NULL)
  )
);

-- One open close per person: the engine's second close of the same account loses on this (23505) instead of writing a twin.
CREATE UNIQUE INDEX IF NOT EXISTS account_closures_one_open ON public.account_closures (user_id) WHERE state = 'closed';
-- The undo page finds its row by the hash of the token in the link.
CREATE UNIQUE INDEX IF NOT EXISTS account_closures_undo_token ON public.account_closures (undo_token_hash) WHERE undo_token_hash IS NOT NULL;
-- The nightly wipe: open closes whose 14 days have run (it reads state = 'closed' only, never a reopened row).
CREATE INDEX IF NOT EXISTS account_closures_due_idx ON public.account_closures (purge_after) WHERE state = 'closed';
-- A person's history on the support console's person page.
CREATE INDEX IF NOT EXISTS account_closures_user_idx ON public.account_closures (user_id, closed_at DESC);

ALTER TABLE public.account_closures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_closures FROM anon, authenticated;
-- The server's own access (Supabase stops auto-granting a new table 2026-10-30): the close engine, the undo page and the wipe.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_closures TO service_role;

COMMENT ON TABLE public.account_closures IS 'One row per "close my account" (CLOSE_MY_ACCOUNT_PLAN.md §7): state, dates, the undo token''s hash and a snapshot of what was changed. No email, name or contact detail; user_id has no foreign key so the row outlives the account.';
COMMENT ON COLUMN public.account_closures.user_id IS 'The closed account (auth.users id). No foreign key on purpose: the row is the dated record that outlives a deleted account.';
COMMENT ON COLUMN public.account_closures.state IS 'closed = the 14 days, reversible; reopened = undone by the emailed link; wiped = day 14, for good.';
COMMENT ON COLUMN public.account_closures.closed_via IS 'app = the signed-in Close account screen (web or store app); web_request = the public request page''s emailed link.';
COMMENT ON COLUMN public.account_closures.purge_after IS 'closed_at + 14 days: the undo link''s last moment and the nightly wipe''s first.';
COMMENT ON COLUMN public.account_closures.undo_token_hash IS 'SHA-256 of the undo link''s token, never the token. Required while closed; kept when used (reopened), so a second press can say "already used"; cleared at wipe.';
COMMENT ON COLUMN public.account_closures.snapshot IS 'jsonb object (shape: AccountClosureSnapshot in lib/account-close-plan.ts): every row the close changed with its previous status, and every paid coach team the close set not to renew. Undo restores from it; cleared at wipe.';
COMMENT ON COLUMN public.account_closures.reopened_at IS 'When the undo link was used; set only with state = reopened.';
COMMENT ON COLUMN public.account_closures.final_email_at IS 'When the day-14 "closed for good" email went, before the address was wiped: a wipe that resumes never sends it twice.';
COMMENT ON COLUMN public.account_closures.wiped_at IS 'When the nightly job wiped the account for good; set only with state = wiped.';
COMMENT ON COLUMN public.account_closures.end_state IS 'deleted = no record named the person, the account was deleted; kept_as_who = a record names them, the account stays as a placeholder with a display name only (§6.4).';

COMMIT;
