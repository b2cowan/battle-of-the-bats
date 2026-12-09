-- 617_a_game_on_club_time_is_never_deleted.sql
--
-- Scheduling simplicity pass, Session B (stage 3), "fix the open defect first" (build prompt, Session B, item 6; parent plan
-- SCHEDULING_END_TO_END_PLAN.md §5 Stage 8, "Rep home games", ruling 7: "a club change keeps the game, a removal cancels and
-- never deletes"). Owner's go 2026-12-08 ("all as recommended, yes to dev"); /dba read 2026-12-08.
--
-- The defect: when the club removes a slot (Send the changes) or a give retires the giver's practice, each event on it goes
-- through club_practice_retire (mig 326), which CANCELS an event the coach worked on and DELETES one that is untouched.
-- "Worked on" (club_practice_worked_on) read only a practice's own fields and the coach's records (attendance, lineup, notes
-- ...). From Session B a coach can make the club's practice a home game, and a game with a score but no lineup or attendance
-- read as untouched: it was deleted, score and all.
--
-- The fix: a club-slot event that is anything but a practice (the coach made it a game: event_type is no longer 'practice'),
-- or that carries an opponent, a score or a result (a practice turned back from a game keeps what was typed), is worked on.
-- So a game on the club's time is cancelled and kept, never deleted. A plain untouched practice is deleted as before.
--
-- Same signature, language, volatility and SECURITY DEFINER as mig 326; search_path now `public, pg_temp` (Findings #57/#58); the privileges are re-stated as 326 set
-- them (server only). Adds NO tables and NO columns: **the check:migrations drift gate CANNOT detect prod missing this
-- migration**; it is tracked in MANUAL_PROD_STEPS.json. Idempotent (create or replace).

create or replace function public.club_practice_worked_on(p_event uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from rep_team_events e
     where e.id = p_event
       and (e.arrival_time is not null or e.uniform is not null
            or nullif(btrim(coalesce(e.description, '')), '') is not null
            or (e.resources is not null and jsonb_typeof(e.resources) = 'array' and jsonb_array_length(e.resources) > 0)
            or e.practice_plan is not null or e.practice_recap is not null or e.practice_plan_sent_at is not null
            -- mig 617: a game made on the club's time (or a practice turned back from one) is never deleted.
            or e.event_type <> 'practice'
            or nullif(btrim(coalesce(e.opponent, '')), '') is not null
            or e.team_score is not null or e.opponent_score is not null
            or nullif(btrim(coalesce(e.result, '')), '') is not null)
  )
  or exists (select 1 from rep_team_event_attendance where event_id = p_event)
  or exists (select 1 from rep_team_lineups where event_id = p_event)
  or exists (select 1 from rep_team_event_tags where event_id = p_event)
  or exists (select 1 from rep_player_awards where event_id = p_event)
  or exists (select 1 from rep_team_expenses where event_id = p_event)
  or exists (select 1 from rep_player_notes where event_id = p_event)
  or exists (select 1 from rep_team_evaluation_sessions where event_id = p_event)
  or exists (select 1 from rep_team_call_up_appearances where event_id = p_event)
  or exists (select 1 from rep_team_game_moments where event_id = p_event)
  or exists (select 1 from rep_team_opponent_observations where event_id = p_event);
$$;

revoke all on function public.club_practice_worked_on(uuid) from public, anon, authenticated;
grant execute on function public.club_practice_worked_on(uuid) to service_role;
