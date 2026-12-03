-- 590 · A family's request to withdraw from a paid club event waits in Needs attention (Board Ready Stage 5 Part 4 Session 4B,
-- Session 1, 2026-12-02). The new kind 'event_withdraw_request' (lib/notification-labels.ts: 'act'; its end rule in
-- lib/needs-attention.ts) joins the two Needs-attention indexes, as every Needs-attention kind does
-- (tests/unit/needs-attention-clears-itself.test.ts holds the lists equal). Index only: no table, no data.
-- The live list is mig 574's (the last to re-make them) + 'event_withdraw_request'.

drop index if exists public.notifications_user_needs_attention_idx;
create index notifications_user_needs_attention_idx
  on public.notifications (user_id, event_type)
  where cleared_at is null
    and event_type in ('assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed', 'card_refund_failed',
                       'card_refund_still_enrolled', 'card_refund_unmatched',
                       'card_refund_whose', 'club_hand_back_asked', 'club_hand_back_unasked',
                       'club_payment_handed_off', 'club_schedule_review', 'club_schedule_trade_offered',
                       'club_schedule_trade_owed',
                       'debit_returned', 'debit_reversed', 'event_withdraw_request',
                       'house_league_withdraw_request', 'online_payment_not_recorded', 'online_payment_over',
                       'payment_failed', 'payments_ending', 'payments_terms_changed', 'payouts_need_attention',
                       'sponsor_refund_to_finish', 'sponsor_refund_twice',
                       'team_coach_payment_reminder', 'team_money_sent',
                       'team_move_requested', 'team_no_show', 'team_request_filed', 'team_request_holding_payout');

drop index if exists public.notifications_org_needs_attention_idx;
create index notifications_org_needs_attention_idx
  on public.notifications (org_id, event_type)
  where cleared_at is null
    and event_type in ('assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed', 'card_refund_failed',
                       'card_refund_still_enrolled', 'card_refund_unmatched',
                       'card_refund_whose', 'club_hand_back_asked', 'club_hand_back_unasked',
                       'club_payment_handed_off', 'club_schedule_review', 'club_schedule_trade_offered',
                       'club_schedule_trade_owed',
                       'debit_returned', 'debit_reversed', 'event_withdraw_request',
                       'house_league_withdraw_request', 'online_payment_not_recorded', 'online_payment_over',
                       'payment_failed', 'payments_ending', 'payments_terms_changed', 'payouts_need_attention',
                       'sponsor_refund_to_finish', 'sponsor_refund_twice',
                       'team_coach_payment_reminder', 'team_money_sent',
                       'team_move_requested', 'team_no_show', 'team_request_filed', 'team_request_holding_payout');
