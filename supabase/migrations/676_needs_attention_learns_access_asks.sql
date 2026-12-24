-- 676: the Needs-attention indexes learn a member's ask for access (Club seats Stage 4, Session 4A).
--
-- Migration 675 added the ask; its notice, `access_asked`, waits on someone (an owner or a member manager answers it, or
-- leaves it), so it is a Needs-attention kind (lib/notification-labels.ts NOTIFICATION_CATEGORY = 'act', resolver in
-- lib/needs-attention.ts). The two partial indexes list every such kind (tests/unit/needs-attention-clears-itself.test.ts
-- holds the lists to NEEDS_ATTENTION_KINDS). Otherwise 638's definitions, unchanged. `access_given` is a plain notice ('know').

begin;
set local lock_timeout = '15s';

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
                       'team_no_show', 'team_request_filed', 'team_request_holding_payout');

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
                       'team_no_show', 'team_request_filed', 'team_request_holding_payout');

commit;
