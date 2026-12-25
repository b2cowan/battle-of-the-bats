-- 681_a_team_asks_for_field_time.sql
--
-- Club seats Stage 4, Session 4B (build prompt docs/projects/active/CLUB_SEATS_STAGE4_BUILD_PROMPT.md; ruling 14 as re-ruled by the
-- owner 2026-12-25; legal check docs/agents/legal/CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md, addendum 2026-12-25). A coach booking on
-- the club's field at a time the club hasn't given the team presses "Ask for this time"; the ask waits on the Overview and the
-- Schedules page of the owners, the admins and the Fields and permits holders.
--
-- WHAT CHANGES
--   rep_team_time_asks (NEW, server-only): one row per team.
--     team_id      the team (primary key: one ask per team in 7 days, whoever on it asked); goes with the team
--     org_id       the club (the tenancy anchor)
--     asked_by     who asked (goes with the account: lib/account-close-plan.ts `delete-at-close`)
--     asked_at     when it last asked
--     left_at      set by "Leave it", or once the last asked date has passed. The row then says only that this team asked and when,
--                  for the 7-day rule, and is swept after it
--     org_venue_id, facility_id, starts_at, ends_at (the first date asked for), dates (how many), last_ends_at (the clock that ends
--                  the ask). Ids, times and a whole number: no typed text (legal MUST 1 as amended). An ask for a place the club
--                  has deleted means nothing, so it goes with the place.
--   The check `rep_team_time_asks_waiting_or_bare` holds legal MUST A3: a waiting ask has its asker and its time; an ended one has
--   neither.
--   Deleted when the club sends the team time (lib/club-schedule-send.ts).
--   RLS on, no policies, nothing to anon/authenticated (mig 675's shape).
--
--   The two Needs-attention indexes learn `team_time_asked` (as 676 did for `access_asked`); otherwise 676's definitions, unchanged.
--
-- Visible to the drift check (a table), so no MANUAL_PROD_STEPS entry. No data is written. Re-runnable.

begin;
set local lock_timeout = '15s';

create table if not exists public.rep_team_time_asks (
  team_id       uuid not null references public.rep_teams(id) on delete cascade,
  org_id        uuid not null references public.organizations(id) on delete cascade,
  asked_by      uuid references auth.users(id) on delete cascade,
  asked_at      timestamptz not null default now(),
  left_at       timestamptz,
  org_venue_id  uuid references public.org_venues(id) on delete cascade,
  facility_id   uuid references public.org_venue_facilities(id) on delete cascade,
  starts_at     timestamptz,
  ends_at       timestamptz,
  dates         smallint,
  last_ends_at  timestamptz,
  constraint rep_team_time_asks_pkey primary key (team_id),
  constraint rep_team_time_asks_waiting_or_bare check (
    (left_at is null and asked_by is not null and org_venue_id is not null and starts_at is not null and ends_at > starts_at
      and dates is not null and dates >= 1 and last_ends_at is not null and last_ends_at >= ends_at)
    or (left_at is not null and asked_by is null and org_venue_id is null and facility_id is null and starts_at is null
      and ends_at is null and dates is null and last_ends_at is null)
  )
);
create index if not exists rep_team_time_asks_org_id_idx on public.rep_team_time_asks (org_id, asked_at);

alter table public.rep_team_time_asks enable row level security;
revoke all on public.rep_team_time_asks from anon, authenticated;
grant select, insert, update, delete on public.rep_team_time_asks to service_role;

comment on table public.rep_team_time_asks is
  'Club seats Stage 4 (mig 681): a team''s coach asking the club for field time ("Ask for this time"), one row per team. Server-only. Deleted when the club sends the team time. No free text.';
comment on column public.rep_team_time_asks.left_at is
  'Set by "Leave it" or once the last asked date has passed: the asker and what was asked are cleared with it, and the row is kept only so the 7-day rule holds, then swept.';

drop index if exists public.notifications_user_needs_attention_idx;
create index notifications_user_needs_attention_idx
  on public.notifications (user_id, event_type)
  where cleared_at is null
    and event_type in ('access_asked', 'assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed',
                       'card_refund_failed', 'card_refund_still_enrolled', 'card_refund_unmatched', 'card_refund_whose',
                       'club_hand_back_asked', 'club_hand_back_unasked', 'club_payment_handed_off', 'club_schedule_review',
                       'club_schedule_trade_offered', 'club_schedule_trade_owed', 'debit_returned', 'debit_reversed',
                       'event_team_take_off_request', 'event_withdraw_request', 'house_league_withdraw_request',
                       'online_payment_not_recorded', 'online_payment_over', 'payment_failed', 'payments_ending',
                       'payments_terms_changed', 'payouts_need_attention', 'sponsor_refund_to_finish',
                       'sponsor_refund_twice', 'team_coach_payment_reminder', 'team_money_sent', 'team_move_requested',
                       'team_no_show', 'team_request_filed', 'team_request_holding_payout', 'team_time_asked');

drop index if exists public.notifications_org_needs_attention_idx;
create index notifications_org_needs_attention_idx
  on public.notifications (org_id, event_type)
  where cleared_at is null
    and event_type in ('access_asked', 'assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed',
                       'card_refund_failed', 'card_refund_still_enrolled', 'card_refund_unmatched', 'card_refund_whose',
                       'club_hand_back_asked', 'club_hand_back_unasked', 'club_payment_handed_off', 'club_schedule_review',
                       'club_schedule_trade_offered', 'club_schedule_trade_owed', 'debit_returned', 'debit_reversed',
                       'event_team_take_off_request', 'event_withdraw_request', 'house_league_withdraw_request',
                       'online_payment_not_recorded', 'online_payment_over', 'payment_failed', 'payments_ending',
                       'payments_terms_changed', 'payouts_need_attention', 'sponsor_refund_to_finish',
                       'sponsor_refund_twice', 'team_coach_payment_reminder', 'team_money_sent', 'team_move_requested',
                       'team_no_show', 'team_request_filed', 'team_request_holding_payout', 'team_time_asked');

commit;
