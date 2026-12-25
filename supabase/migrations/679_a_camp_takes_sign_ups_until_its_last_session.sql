-- 679_a_camp_takes_sign_ups_until_its_last_session.sql
--
-- Board Ready Stage 7 (camps and clinics), owner ruling 2026-12-25 (answer 3 of the seven): a camp takes sign-ups until its LAST
-- session still on starts, or the end of the club's "Sign up by" day when that is earlier. Before this it stopped when the first
-- session started, because the camp's own row copies its first session's day and time (mig 660 club_event_sessions_follow).
--
--   club_event_signups_close_at(event)   RE-DEFINED from 569. A camp or clinic: the latest start among its sessions not cancelled
--                                        (every session cancelled: the first session's start, as before; each is closed anyway).
--                                        Every other event is unchanged: its own start, or the end of an all-day event's first day.
--                                        Asked by the family's sign-up (666 club_camp_signup_place) and "Join the waitlist again"
--                                        (666 club_camp_family_act). A session that started still closes itself there.
--   club_events_signup_closes_by_start   RE-MADE from 569. "Sign up by" on or before the first day stays the rule for an event; a
--                                        camp's may be later. The app checks a camp's against its last session's first day. No
--                                        limit here, because the sessions are saved before the camp's own row: a limit would refuse
--                                        a save that moves or removes a session while the old day still stands. A later day opens
--                                        nothing: the closing rule above takes the earlier one.
--
-- lib/club-event-signup.ts `signupClosesAt` (with lib/club-event-camp.ts `lastSessionStartsAt`) is the same rule in the app: change both.
--
-- Nothing else follows: early bird, the rest's due day, the reminder, the 90-day clean-up, refunds and withdrawing read the camp's
-- own first and last day as they did. No table, no data write. Re-runnable (re-running 569 later puts both back: run this again
-- after it). ORDER on production: after 660, 666 and 678 (MANUAL_PROD_STEPS.json), before any promote carrying this code.

begin;
set local lock_timeout = '15s';

create or replace function public.club_event_signups_close_at(e public.club_events)
returns timestamptz language sql stable set search_path = public, pg_temp as $$
  select least(u.latest, coalesce(((e.signup_closes_on + 1)::timestamp at time zone 'America/Toronto'), u.latest))
    from (select coalesce(
            case when e.kind in ('camp', 'clinic') then
              (select max(club_camp_session_starts_at(s)) from club_event_sessions s where s.event_id = e.id and s.cancelled_at is null)
            end,
            club_event_family_until(e)) as latest) u
$$;
revoke all on function public.club_event_signups_close_at(public.club_events) from public, anon, authenticated;

alter table public.club_events drop constraint if exists club_events_signup_closes_by_start;
alter table public.club_events add constraint club_events_signup_closes_by_start
  check (signup_closes_on is null or kind in ('camp', 'clinic') or signup_closes_on <= starts_on);

comment on column public.club_events.signup_closes_on is
  'Sign up by: sign-ups close at the end of this day (America/Toronto), or when the event starts if that is sooner (an all-day event, the end of its first day). Null = then. On or before starts_on, except a camp or clinic (mig 679): theirs closes when the last session not cancelled starts, and the day may fall after starts_on.';

commit;
