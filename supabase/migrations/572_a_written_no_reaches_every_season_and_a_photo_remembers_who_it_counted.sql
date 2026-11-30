-- ---------------------------------------------------------------
-- Migration 572 — Club Website Stage 3, Session 3F-2: a written No for a player who has left or played in a past season
-- (build prompt item 4b), and unticking a player after the pick (item 4c).
-- (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md Session 3F-2; drawing
-- docs/projects/active/CLUB_WEBSITE_STAGE3F2_DRAWINGS.html, https://claude.ai/artifact/C4fCoGv7minNchaujb3Ee1; owner ruled
-- 2026-11-30 "Stage 3F-2 asks: B1 A · B2 A · B3 A · B4 A · C1 A · C2 A · C3 A · C4 A · L1 A".) Builds on 559 and 566. Every photo
-- surface stays behind the photo switch (lib/club-photos-switch.ts), off on production until the new policy versions are in force.
--
-- WHAT CHANGES
--   photo_subjects.child_id     NEW, nullable, FK → org_children ON DELETE SET NULL (/legal 3F-2: a deleted child leaves no
--                               identity on a photo). Filled from the roster place when a player is counted (the guard, on
--                               INSERT), and backfilled below. It is NOT cleared when the roster place is deleted (a coach removes
--                               a call-up, the club undoes a tryout acceptance; roster_player_id goes NULL), so the club's photo
--                               window can still say WHO is holding the photo back ("Kai Morgan, no longer on the roster") and the
--                               club can untick them by name (C3 A). The subject still holds the photo exactly as before
--                               (photo_may_show and photo_place read roster_player_id IS NULL as a hold; nothing here changes
--                               that), so a place deleted under a written No (which cascades the No) fails closed.
--                               Privacy 2027-01-11 §9: "The record of who the club said is in a photo is deleted with the photo"
--                               — the row cascades with its photo, so the child's id goes with it.
--                               ⚠ If two children are later joined into one (Stage 14) and the other is deleted, the id clears
--                               and the window falls back to the nameless line; the hold is unchanged.
--   photo_subjects_guard()      Redefined: INSERT fills child_id; UPDATE also lets child_id be filled ONCE with the place's own
--                               child (the backfill) or go to NULL (the child's deletion). Everything else is as 559.
--   photo_untick()              NEW, service role. Untick counted players AFTER the pick (4c): only subjects of this photo still
--                               counted; refuses a photo our staff told the club about ('told': it never goes back by the club's
--                               hand, owner 2026-11-28/29); never places anything. Who may call it: owners, admins and the News and
--                               Photos holder, the same as at the pick (C4 A) — the route checks.
--   photo_record_written_no()   NEW, service role. One written No for a child (4b, B2 A): a club row on EVERY rep roster place the
--                               child has had with the club, any team, any season, any status, skipping a place whose answer is
--                               already No — in ONE transaction, so the 566 trigger takes each place's photos off the site at
--                               once. It locks every photo those places are counted in first, in id order (the one lock order
--                               photo_place and the 566 trigger use), so the trigger's per-row locks never cross another writer's.
--                               The stored words are the sentence the club confirmed and its version (/legal 3F-2 MUST-FIX 1;
--                               Privacy 2027-01-11 §5 as changed the same day, L1 A). Owners and admins only — the route checks.
--   org_children_join()         Re-created from mig 485, unchanged but for one step: the absorbed child's photo_subjects
--                               follow the kept child (a table with a foreign key to org_children must be carried by the join,
--                               tests/unit/family-availability-session4.test.ts), under two transaction-local settings the guard
--                               reads so it allows exactly that move.
--   Clocks                      Unchanged (B4 A): the 566 trigger moves a photo it took off the site to 90 days; every other
--                               photo keeps its 12 months (Privacy §9).
--
-- Applied to dev only. Production: MANUAL_PROD_STEPS.json, after 566 (and 571's schedule is separate).
-- ---------------------------------------------------------------

ALTER TABLE public.photo_subjects
  ADD COLUMN IF NOT EXISTS child_id uuid REFERENCES public.org_children(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS photo_subjects_child_idx ON public.photo_subjects (child_id) WHERE child_id IS NOT NULL;
COMMENT ON COLUMN public.photo_subjects.child_id IS
  'The child this subject counted (mig 572), kept when the roster place is deleted so the club can name and untick them (3F-2 C3). Never shown to a coach; deleted with the photo.';

CREATE OR REPLACE FUNCTION public.photo_subjects_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_org uuid; v_team uuid; v_year uuid; r_team uuid; r_year uuid; r_child uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT org_id, team_id, program_year_id INTO v_org, v_team, v_year FROM photos WHERE id = NEW.photo_id;
    IF v_team IS NULL THEN
      RAISE EXCEPTION 'photo_subjects: a no-team photo has nobody in it' USING ERRCODE = 'check_violation';
    END IF;
    NEW.org_id := v_org;
    IF NEW.roster_player_id IS NULL THEN
      RAISE EXCEPTION 'photo_subjects: a subject is a roster place' USING ERRCODE = 'check_violation';
    END IF;
    SELECT team_id, program_year_id, child_id INTO r_team, r_year, r_child FROM rep_roster_players WHERE id = NEW.roster_player_id;
    IF r_team IS DISTINCT FROM v_team OR r_year IS DISTINCT FROM v_year THEN
      RAISE EXCEPTION 'photo_subjects: the player is not on this photo''s team that season' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.unticked_at IS NOT NULL THEN
      RAISE EXCEPTION 'photo_subjects: a subject is written ticked' USING ERRCODE = 'check_violation';
    END IF;
    NEW.child_id := r_child; -- always the place's own child, whatever the writer passed (mig 572)
    RETURN NEW;
  END IF;
  -- UPDATE (allow-list): the roster place, a user or the child going to NULL (their deletion — FK SET NULL is an UPDATE), the
  -- child set to the place's own child (572's backfill) or moved by org_children_join, and one untick.
  IF (to_jsonb(NEW) - ARRAY['roster_player_id', 'added_by', 'unticked_at', 'unticked_by', 'child_id'])
       IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['roster_player_id', 'added_by', 'unticked_at', 'unticked_by', 'child_id'])
     OR NOT photo_kept_or_cleared(OLD.roster_player_id, NEW.roster_player_id)
     OR NOT photo_kept_or_cleared(OLD.added_by, NEW.added_by)
     -- Each allowance is COALESCEd to false: an unknown (an unset setting, a missing place) must never let a change through.
     OR NOT (photo_kept_or_cleared(OLD.child_id, NEW.child_id)
             -- the place's own child (572's backfill; a join re-points the place first)
             OR COALESCE(OLD.roster_player_id IS NOT NULL
                 AND NEW.child_id = (SELECT child_id FROM rep_roster_players WHERE id = OLD.roster_player_id), false)
             -- org_children_join's move of an absorbed child (its two transaction-local settings)
             OR COALESCE(OLD.child_id::text = NULLIF(current_setting('app.child_join_absorb', true), '')
                 AND NEW.child_id::text = NULLIF(current_setting('app.child_join_keep', true), ''), false))
     OR (OLD.unticked_at IS NOT NULL AND (NEW.unticked_at IS DISTINCT FROM OLD.unticked_at
         OR NOT photo_kept_or_cleared(OLD.unticked_by, NEW.unticked_by))) THEN
    RAISE EXCEPTION 'photo_subjects: only an untick may change a subject, once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_subjects_guard() FROM PUBLIC, anon, authenticated;

-- The backfill: every subject whose place still exists takes that place's child.
UPDATE public.photo_subjects s SET child_id = rp.child_id
  FROM public.rep_roster_players rp
 WHERE rp.id = s.roster_player_id AND s.child_id IS NULL AND rp.child_id IS NOT NULL;

-- ── photo_untick(): a counted player isn't in this photo (4c) ──────────────────────────────────────────────────────
-- Answers the number unticked, or: -1 'gone' (not this club's, not a kept team photo), -2 'told' (our staff told the club a
-- parent asked for it to come down: unticking can't change that, so it is refused rather than recorded).
CREATE OR REPLACE FUNCTION public.photo_untick(p_org_id uuid, p_photo_id uuid, p_subject_ids uuid[], p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE p record; n integer;
BEGIN
  SELECT id, team_id, state INTO p FROM photos WHERE id = p_photo_id AND org_id = p_org_id FOR UPDATE;
  IF NOT FOUND OR p.state <> 'kept' OR p.team_id IS NULL THEN RETURN -1; END IF;
  IF EXISTS (SELECT 1 FROM photo_staff_requests r WHERE r.photo_id = p_photo_id AND r.put_back_at IS NULL) THEN RETURN -2; END IF;
  -- Every untick keeps who and when (Privacy §5 "we keep who said so and when"); the guard allows each one once.
  UPDATE photo_subjects SET unticked_at = now(), unticked_by = p_user_id
   WHERE photo_id = p_photo_id AND org_id = p_org_id AND unticked_at IS NULL
     AND id = ANY (COALESCE(p_subject_ids, '{}'::uuid[]));
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.photo_untick(uuid, uuid, uuid[], uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_untick(uuid, uuid, uuid[], uuid) TO service_role;

-- ── photo_record_written_no(): one written No for a child, every team and season (4b) ──────────────────────────────
-- Answers {"places": n, "answer_ids": [...]}, or NULL when the child has no rep roster place with this club. The caller counts
-- the placements the 566 trigger took down (taken_down_answer_id = any answer_ids).
CREATE OR REPLACE FUNCTION public.photo_record_written_no(
  p_org_id uuid, p_child_id uuid, p_user_id uuid, p_guardian_name text, p_guardian_email text, p_written_on date,
  p_words_version text, p_words_shown text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_places uuid[]; v_ids uuid[] := '{}'; v_id uuid; v_place uuid;
BEGIN
  SELECT array_agg(rp.id ORDER BY rp.id) INTO v_places FROM rep_roster_players rp
   WHERE rp.org_id = p_org_id AND rp.child_id = p_child_id;
  IF v_places IS NULL THEN RETURN NULL; END IF;
  -- Lock every photo these places are counted in, in id order, before the trigger locks them one insert at a time.
  PERFORM 1 FROM photos WHERE id IN (
    SELECT s.photo_id FROM photo_subjects s WHERE s.org_id = p_org_id AND s.roster_player_id = ANY (v_places)
  ) ORDER BY id FOR UPDATE;
  FOREACH v_place IN ARRAY v_places LOOP
    CONTINUE WHEN photo_effective_answer(v_place) = 'no';
    INSERT INTO photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind,
                               recorded_by_user_id, written_guardian_name, written_on, guardian_email)
    VALUES (p_org_id, v_place, 'no', p_words_version, p_words_shown, 'club', p_user_id, p_guardian_name, p_written_on,
            NULLIF(btrim(COALESCE(p_guardian_email, '')), ''))
    RETURNING id INTO v_id;
    v_ids := v_ids || v_id;
  END LOOP;
  RETURN jsonb_build_object('places', array_length(v_places, 1), 'answer_ids', to_jsonb(v_ids));
END $$;
REVOKE ALL ON FUNCTION public.photo_record_written_no(uuid, uuid, uuid, text, text, date, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_record_written_no(uuid, uuid, uuid, text, text, date, text, text) TO service_role;

-- ── org_children_join(): re-created from mig 485, the absorbed child's photo subjects follow the kept child ─────────
create or replace function public.org_children_join(p_keep uuid, p_absorb uuid, p_keep_identity boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_keep_year   int;
  v_absorb_year int;
  k record;
  a record;
begin
  if p_keep is null or p_absorb is null or p_keep = p_absorb then return; end if;
  perform 1 from public.org_children where id in (p_keep, p_absorb) order by id for update;
  if (select count(*) from public.org_children where id in (p_keep, p_absorb)) < 2 then return; end if;
  if (select org_id from public.org_children where id = p_keep)
     is distinct from (select org_id from public.org_children where id = p_absorb) then
    raise exception 'org_child_other_org: two children of different organizations cannot be joined' using errcode = '23514';
  end if;
  select max(y.year) into v_keep_year
    from public.rep_roster_players r join public.rep_program_years y on y.id = r.program_year_id where r.child_id = p_keep;
  select max(y.year) into v_absorb_year
    from public.rep_roster_players r join public.rep_program_years y on y.id = r.program_year_id where r.child_id = p_absorb;
  select medical_notes, emergency_contact_name, emergency_contact_phone, date_of_birth into k from public.org_children where id = p_keep;
  select medical_notes, emergency_contact_name, emergency_contact_phone, date_of_birth into a from public.org_children where id = p_absorb;

  update public.rep_roster_players       set child_id = p_keep where child_id = p_absorb;
  update public.rep_tryout_registrations set child_id = p_keep where child_id = p_absorb;
  update public.league_registrations     set child_id = p_keep where child_id = p_absorb;

  -- (445, re-keyed by 453) The parent links ride with the entries. Two live links for one address (one from each child) would
  -- collide with the live-unique rule, and the person is the same: the more connected one stays (verified over waiting over
  -- invited over requested; on a tie the kept child's), the other is ended ('merged'). Then every remaining link of the absorbed
  -- child becomes the kept child's. (The two-guardian cap still applies: a join that would give one child a third live guardian
  -- raises guardian_cap_reached and nothing moves.)
  update public.family_links l
     set status = 'revoked', revoked_at = now(), ended_by = 'merged', calendar_token_hash = null, updated_at = now()
   where l.child_id in (p_keep, p_absorb)
     and l.status not in ('declined', 'revoked')
     and exists (
       select 1 from public.family_links o
        where o.id <> l.id
          and o.child_id in (p_keep, p_absorb) and o.child_id <> l.child_id
          and o.invited_email = l.invited_email and o.role = l.role
          and o.status not in ('declined', 'revoked')
          and (
            (case o.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
              > (case l.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
            or (
              (case o.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
                = (case l.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
              and o.child_id = p_keep
            )
          )
     );
  update public.family_links set child_id = p_keep where child_id = p_absorb;
  -- (453) A rep coach's open invitation names the child too: it follows, rather than cascading away with the absorbed record.
  update public.family_invitations set child_id = p_keep where child_id = p_absorb;
  insert into public.child_match_rejections (child_a_id, child_b_id, door, rejected_by, rejected_at)
  select least(p_keep, x.other), greatest(p_keep, x.other), x.door, x.rejected_by, x.rejected_at
    from (
      select case when r.child_a_id = p_absorb then r.child_b_id else r.child_a_id end as other,
             r.door, r.rejected_by, r.rejected_at
        from public.child_match_rejections r
       where p_absorb in (r.child_a_id, r.child_b_id)
    ) x
   where x.other <> p_keep
  on conflict (child_a_id, child_b_id) do nothing;

  if coalesce(v_absorb_year, -1) > coalesce(v_keep_year, -1) then
    update public.org_children
       set medical_notes           = coalesce(a.medical_notes, k.medical_notes),
           emergency_contact_name  = coalesce(a.emergency_contact_name, k.emergency_contact_name),
           emergency_contact_phone = coalesce(a.emergency_contact_phone, k.emergency_contact_phone),
           date_of_birth           = coalesce(k.date_of_birth, a.date_of_birth), -- (review) a keeper with none takes the other's
           updated_at = now()
     where id = p_keep;
  else
    update public.org_children
       set medical_notes           = coalesce(k.medical_notes, a.medical_notes),
           emergency_contact_name  = coalesce(k.emergency_contact_name, a.emergency_contact_name),
           emergency_contact_phone = coalesce(k.emergency_contact_phone, a.emergency_contact_phone),
           date_of_birth           = coalesce(k.date_of_birth, a.date_of_birth), -- (review) a keeper with none takes the other's
           updated_at = now()
     where id = p_keep;
  end if;
  update public.rep_roster_players r
     set medical_notes = c.medical_notes,
         emergency_contact_name = c.emergency_contact_name,
         emergency_contact_phone = c.emergency_contact_phone
    from public.org_children c, public.rep_program_years y
   where c.id = p_keep
     and r.child_id = p_keep
     and y.id = r.program_year_id
     and y.status in ('draft', 'active')
     and (nullif(btrim(r.medical_notes), ''), nullif(btrim(r.emergency_contact_name), ''),
          nullif(btrim(r.emergency_contact_phone), ''))
         is distinct from (c.medical_notes, c.emergency_contact_name, c.emergency_contact_phone);
  -- 572: a photo keeps who it counted after its roster place is gone (3F-2 C3); the absorbed child's subjects follow the
  -- kept child. The two settings let photo_subjects_guard allow exactly this move (they end with the transaction).
  perform set_config('app.child_join_absorb', p_absorb::text, true), set_config('app.child_join_keep', p_keep::text, true);
  update public.photo_subjects set child_id = p_keep where child_id = p_absorb;
  delete from public.org_children where id = p_absorb;
  -- (445) The Children queue keeps the record the reviewer chose, name and birth date included.
  if not p_keep_identity then
    perform public.org_child_rename_from_entries(p_keep);
  end if;
end;
$$;

revoke all on function public.org_children_join(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.org_children_join(uuid, uuid, boolean) to service_role;
