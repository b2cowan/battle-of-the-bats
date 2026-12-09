-- 624_the_staff_hold_refusals_carry_a_marker.sql
--
-- Club Website staff take-down cleanup (docs/projects/active/CLUB_WEBSITE_STAFF_TAKEDOWN_CLEANUP_PROMPT.md, item 3; /db shape
-- review 2026-12-09). Mig 623's hold triggers refuse with SQLSTATE check_violation (23514), and the product recognised them by
-- the WORDING of the message (lib/club-site-holds.ts isHoldRefusal). Reword a message and a held item reads as a 500.
--
-- Now each refusal that means "our staff are holding this item", or "only our staff step does this", also carries
-- HINT = 'club_site_hold', and isHoldRefusal reads that. The sqlstate is unchanged (check_violation), so every existing
-- EXCEPTION WHEN check_violation handler still catches them; the hint is an extra field PostgREST returns as error.hint.
--
-- Left unmarked on purpose: "never written already taken down/off by FieldLogicHQ" (news_posts_staff_hold_on_insert, and the
-- trophy insert guard). No club write ever creates a row already down by our staff, so it is a bug, never a hold; the old
-- wording match did not read it as held either, so what the club sees does not change.
--
-- Only the two trigger FUNCTIONS are replaced, with every condition and message text exactly as in 623. The triggers stay
-- bound to them; CREATE OR REPLACE restates SECURITY DEFINER and search_path, and the REVOKE is re-issued (no change).
-- Additive: no table, column or row changes.

CREATE OR REPLACE FUNCTION public.news_posts_staff_hold() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.state = 'on_site' AND OLD.state <> 'on_site' AND club_site_post_held(OLD.id) THEN
    RAISE EXCEPTION 'news_posts: FieldLogicHQ is holding this post; only FieldLogicHQ can put it back' USING ERRCODE = 'check_violation', HINT = 'club_site_hold';
  END IF;
  IF (COALESCE(NEW.taken_down_reason, '') = 'staff') <> (COALESCE(OLD.taken_down_reason, '') = 'staff')
     AND NOT club_site_staff_step() THEN
    RAISE EXCEPTION 'news_posts: only FieldLogicHQ''s own step takes a post down for a parent, or puts it back' USING ERRCODE = 'check_violation', HINT = 'club_site_hold';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.news_posts_staff_hold() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.club_trophies_staff_hold() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.hidden_by_staff THEN
      RAISE EXCEPTION 'club_trophies: a trophy is never written already taken off by FieldLogicHQ' USING ERRCODE = 'check_violation';
    END IF;
    -- The same product result as a trophy our staff hold (removed, then added again).
    IF EXISTS (SELECT 1 FROM club_site_staff_requests r
                WHERE r.org_id = NEW.org_id AND r.item_kind = 'trophy' AND r.put_back_at IS NULL
                  AND ((r.trophy_source_event_id IS NOT NULL AND r.trophy_source_event_id = NEW.source_event_id)
                    OR (r.trophy_source_division_id IS NOT NULL AND r.trophy_rep_team_id IS NOT NULL
                        AND r.trophy_source_division_id = NEW.source_division_id AND r.trophy_rep_team_id = NEW.rep_team_id)
                    OR (r.trophy_source_league_division_id IS NOT NULL AND r.trophy_league_team_id IS NOT NULL
                        AND r.trophy_source_league_division_id = NEW.source_league_division_id
                        AND r.trophy_league_team_id = NEW.league_team_id))) THEN
      RAISE EXCEPTION 'club_trophies: FieldLogicHQ is holding this trophy; only FieldLogicHQ can put it back' USING ERRCODE = 'check_violation', HINT = 'club_site_hold';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.hidden_by_staff IS DISTINCT FROM OLD.hidden_by_staff AND NOT club_site_staff_step() THEN
    RAISE EXCEPTION 'club_trophies: only FieldLogicHQ''s own step takes a trophy off for a parent, or puts it back' USING ERRCODE = 'check_violation', HINT = 'club_site_hold';
  END IF;
  IF club_site_trophy_held(OLD.id)
     AND ((OLD.state = 'hidden' AND NEW.state = 'on_site')
          OR (NEW.news_post_id IS DISTINCT FROM OLD.news_post_id AND NEW.news_post_id IS NOT NULL)) THEN
    RAISE EXCEPTION 'club_trophies: FieldLogicHQ is holding this trophy; only FieldLogicHQ can put it back' USING ERRCODE = 'check_violation', HINT = 'club_site_hold';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.club_trophies_staff_hold() FROM PUBLIC, anon, authenticated;
