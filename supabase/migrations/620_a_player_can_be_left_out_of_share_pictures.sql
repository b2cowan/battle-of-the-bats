-- 620_a_player_can_be_left_out_of_share_pictures.sql
--
-- Coach Awards and Goals, Stage 4 (plan docs/projects/active/COACH_AWARDS_GOALS_PLAN.md §6 Stage 4; owner ruling L4,
-- 2026-12-08, recorded in COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md Part 1; legal review
-- docs/agents/legal/COACH_AWARD_SHARE_PICTURE_REVIEW.md Recommendation 7).
--
-- WHAT CHANGES:
--   rep_roster_players.leave_out_of_share_pictures (new, boolean NOT NULL DEFAULT false) — a per-player mark, set on the
--     coach's player page (Safety section) by whoever may edit the roster entry (today the head coach). When true:
--       * the award windows offer no "Share as a picture" door for this player (a quiet line says why);
--       * Season Wrapped's PICTURE leaves out its Most awarded tile when this player is, or ties for, the most awarded
--         (it never names the next player instead). The on-screen Season Wrapped card is unchanged.
--     It does NOT reach the family's own keepsake card (a verified guardian's picture of their own child is the family's
--     choice — owner ruling L4).
--     It is the safety net the content rule cannot give: a child who must not be locatable (custody, protection).
--     Carried by "Start next season" and by bringing back a past player (lib/past-player-rules.ts carriedEntryFields).
-- The tryout accept RPC (mig 169) lists its insert columns, so a new player starts false there with no change.
-- No backfill, no data change. RLS unchanged: the table's existing policies cover every column.

BEGIN;

ALTER TABLE public.rep_roster_players
  ADD COLUMN IF NOT EXISTS leave_out_of_share_pictures boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.rep_roster_players.leave_out_of_share_pictures IS
  'Leave out of share pictures (Coach Awards and Goals Stage 4, L4, mig 620). True: no award share picture for this player, and Season Wrapped''s picture drops its Most awarded tile when this player is or ties for the most awarded. Not the family keepsake. Carried by Start next season. Default false.';

COMMIT;
