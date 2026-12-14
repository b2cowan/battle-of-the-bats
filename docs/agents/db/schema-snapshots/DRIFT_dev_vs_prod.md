# Dev vs Prod — structural drift

**Generated:** 2026-12-14 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 450 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 14 | 0 | — |
| Columns | 208 | 0 | 1 |
| Indexes | 52 | 0 | 2 |
| Constraints | 81 | 0 | — |
| RLS / CHECK | 78 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (14)
- `club_document_types`
- `club_event_team_bill_pays`
- `club_event_team_bill_versions`
- `club_event_team_notices`
- `club_event_team_requests`
- `club_helper_documents`
- `club_helper_file_removals`
- `club_helper_match_rejections`
- `club_helper_reminders`
- `club_helper_role_names`
- `club_helper_roles`
- `club_helpers`
- `club_people_settings`
- `club_trophy_line_dismissals`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (208)
- `club_document_types.created_at`
- `club_document_types.created_by`
- `club_document_types.id`
- `club_document_types.lasts_months`
- `club_document_types.name`
- `club_document_types.needed_by`
- `club_document_types.org_id`
- `club_document_types.retired_at`
- `club_document_types.updated_at`
- `club_event_credit_notes.team_cancel`
- `club_event_credit_notes.team_left_cents`
- `club_event_credit_notes.team_off_adults`
- `club_event_credit_notes.team_off_children`
- `club_event_credit_notes.team_version`
- `club_event_payment_marks.team_entry_id`
- `club_event_payments.due_on`
- `club_event_payments.rep_team_id`
- `club_event_payments.team_billed_by_name`
- `club_event_payments.team_budget_category_id`
- `club_event_payments.team_budget_item_id`
- `club_event_payments.team_carried_by_program_year_id`
- `club_event_payments.team_name`
- `club_event_payments.team_program_year_id`
- `club_event_payments.team_reissued_on`
- `club_event_payments.team_sent_at`
- `club_event_payments.team_sent_by`
- `club_event_payments.team_sent_by_name`
- `club_event_payments.team_sent_method`
- `club_event_payments.team_sent_on`
- `club_event_payments.team_sent_reference`
- `club_event_payments.team_version`
- `club_event_refunds.team_entry_id`
- `club_event_signup_people.asked_off_at`
- `club_event_signup_people.list_key`
- `club_event_signup_people.pending`
- `club_event_signup_people.request_id`
- `club_event_signup_people.roster_player_id`
- `club_event_signup_people.source`
- `club_event_signup_people.staff_user_id`
- `club_event_signup_people.taken_off_at`
- `club_event_signups.kind`
- `club_event_signups.rep_team_id`
- `club_event_signups.sent_at`
- `club_event_signups.sent_by`
- `club_event_signups.sent_by_name`
- `club_event_signups.team_changed_at`
- `club_event_signups.team_changed_by_name`
- `club_event_signups.team_draft_at`
- `club_event_signups.team_name`
- `club_event_signups.team_priced`
- `club_event_team_bill_pays.amount_cents`
- `club_event_team_bill_pays.back_cents`
- `club_event_team_bill_pays.carried_by_program_year_id`
- `club_event_team_bill_pays.created_at`
- `club_event_team_bill_pays.id`
- `club_event_team_bill_pays.org_id`
- `club_event_team_bill_pays.payment_id`
- `club_event_team_bill_pays.received_by_name`
- `club_event_team_bill_pays.received_mark_id`
- `club_event_team_bill_pays.received_method`
- `club_event_team_bill_pays.received_on`
- `club_event_team_bill_pays.received_reference`
- `club_event_team_bill_pays.sent_at`
- `club_event_team_bill_pays.sent_by`
- `club_event_team_bill_pays.sent_by_name`
- `club_event_team_bill_pays.sent_method`
- `club_event_team_bill_pays.sent_on`
- `club_event_team_bill_pays.sent_reference`
- `club_event_team_bill_versions.added_adults`
- `club_event_team_bill_versions.added_children`
- `club_event_team_bill_versions.adult_cents`
- `club_event_team_bill_versions.adult_count`
- `club_event_team_bill_versions.by_name`
- `club_event_team_bill_versions.change`
- `club_event_team_bill_versions.child_cents`
- `club_event_team_bill_versions.child_count`
- `club_event_team_bill_versions.created_at`
- `club_event_team_bill_versions.id`
- `club_event_team_bill_versions.issued_on`
- `club_event_team_bill_versions.off_adults`
- `club_event_team_bill_versions.off_children`
- `club_event_team_bill_versions.org_id`
- `club_event_team_bill_versions.payment_id`
- `club_event_team_bill_versions.tax_cents`
- `club_event_team_bill_versions.total_cents`
- `club_event_team_bill_versions.version`
- `club_event_team_notices.event_id`
- `club_event_team_notices.org_id`
- `club_event_team_notices.reminded_at`
- `club_event_team_notices.rep_team_id`
- `club_event_team_notices.told_at`
- `club_event_team_requests.answered_at`
- `club_event_team_requests.answered_by`
- `club_event_team_requests.answered_by_name`
- `club_event_team_requests.asked_at`
- `club_event_team_requests.asked_by`
- `club_event_team_requests.asked_by_name`
- `club_event_team_requests.created_at`
- `club_event_team_requests.credit_note_id`
- `club_event_team_requests.event_id`
- `club_event_team_requests.id`
- `club_event_team_requests.lowered_cents`
- `club_event_team_requests.off_adults`
- `club_event_team_requests.off_children`
- `club_event_team_requests.org_id`
- `club_event_team_requests.payment_id`
- `club_event_team_requests.refund_id`
- `club_event_team_requests.reminded_at`
- `club_event_team_requests.signup_id`
- `club_event_team_requests.state`
- `club_event_team_requests.told_at`
- `club_event_team_requests.whole`
- `club_events.hold_manual`
- `club_events.moved_from_all_day`
- `club_events.moved_from_start_time`
- `club_events.moved_from_starts_on`
- `club_events.moved_on_at`
- `club_events.teams_pay_by`
- `club_events.who_signs_up`
- `club_group_email_recipients.helper_id`
- `club_helper_documents.created_at`
- `club_helper_documents.expires_on`
- `club_helper_documents.file_name`
- `club_helper_documents.file_path`
- `club_helper_documents.file_remove_after`
- `club_helper_documents.file_size`
- `club_helper_documents.file_type`
- `club_helper_documents.helper_id`
- `club_helper_documents.id`
- `club_helper_documents.org_id`
- `club_helper_documents.received_on`
- `club_helper_documents.recorded_by`
- `club_helper_documents.recorded_by_name`
- `club_helper_documents.superseded_by`
- `club_helper_documents.type_id`
- `club_helper_documents.updated_at`
- `club_helper_file_removals.created_at`
- `club_helper_file_removals.org_id`
- `club_helper_file_removals.path`
- `club_helper_match_rejections.helper_a_id`
- `club_helper_match_rejections.helper_b_id`
- `club_helper_match_rejections.id`
- `club_helper_match_rejections.org_id`
- `club_helper_match_rejections.rejected_at`
- `club_helper_match_rejections.rejected_by`
- `club_helper_reminders.document_id`
- `club_helper_reminders.id`
- `club_helper_reminders.milestone`
- `club_helper_reminders.org_id`
- `club_helper_reminders.sent_at`
- `club_helper_role_names.created_at`
- `club_helper_role_names.created_by`
- `club_helper_role_names.id`
- `club_helper_role_names.name`
- `club_helper_role_names.org_id`
- `club_helper_roles.added_by_name`
- `club_helper_roles.created_at`
- `club_helper_roles.created_by`
- `club_helper_roles.ended_at`
- `club_helper_roles.ended_by`
- `club_helper_roles.ended_by_sync`
- `club_helper_roles.ends_with_season`
- `club_helper_roles.helper_id`
- `club_helper_roles.id`
- `club_helper_roles.league_season_id`
- `club_helper_roles.league_team_id`
- `club_helper_roles.org_id`
- `club_helper_roles.rep_team_id`
- `club_helper_roles.role_label`
- `club_helper_roles.role_name_id`
- `club_helper_roles.season_label`
- `club_helper_roles.seat`
- `club_helper_roles.source`
- `club_helper_roles.source_key`
- `club_helper_roles.started_at`
- `club_helper_roles.team_label`
- `club_helper_roles.title`
- `club_helper_roles.updated_at`
- `club_helpers.added_by_name`
- `club_helpers.created_at`
- `club_helpers.created_by`
- `club_helpers.email`
- `club_helpers.first_mail_at`
- `club_helpers.first_name`
- `club_helpers.id`
- `club_helpers.joined_at`
- `club_helpers.joined_by`
- `club_helpers.joined_into`
- `club_helpers.last_name`
- `club_helpers.org_id`
- `club_helpers.reminders_on`
- `club_helpers.updated_at`
- `club_helpers.user_id`
- `club_people_settings.due_soon_days`
- `club_people_settings.file_clock`
- `club_people_settings.org_id`
- `club_people_settings.reminders_on`
- `club_people_settings.updated_at`
- `club_people_settings.updated_by`
- `club_trophy_line_dismissals.dismissed_at`
- `club_trophy_line_dismissals.org_id`
- `club_trophy_line_dismissals.tournament_id`
- `rep_program_years.team_name`
- `teams.contact_cleared_at`
- `teams.contact_cleared_by`
- `teams.contact_cleared_by_name`
- `tournament_archives.taken_off_by`
- `tournament_archives.taken_off_site_at`

### Only in PROD (0)
_none_

### Type/nullability/default changed (1)
- `club_event_credit_notes.refund_id` — dev: `uuid|uuid|YES|` | prod: `uuid|uuid|NO|`

## Indexes
### Only in DEV (52)
- `club_document_types_name_key`
- `club_document_types_org_idx`
- `club_document_types_pkey`
- `club_event_payments_team_budget_category_idx`
- `club_event_payments_team_budget_item_idx`
- `club_event_payments_team_carried_idx`
- `club_event_payments_team_idx`
- `club_event_payments_team_season_idx`
- `club_event_signup_people_list_key`
- `club_event_signup_people_request_idx`
- `club_event_signups_one_per_team`
- `club_event_team_bill_pays_carried_idx`
- `club_event_team_bill_pays_mark_idx`
- `club_event_team_bill_pays_org_id_idx`
- `club_event_team_bill_pays_payment_idx`
- `club_event_team_bill_pays_pkey`
- `club_event_team_bill_versions_org_id_idx`
- `club_event_team_bill_versions_payment_id_version_key`
- `club_event_team_bill_versions_pkey`
- `club_event_team_notices_org_idx`
- `club_event_team_notices_pkey`
- `club_event_team_requests_one_open`
- `club_event_team_requests_org_idx`
- `club_event_team_requests_pkey`
- `club_helper_documents_helper_idx`
- `club_helper_documents_org_idx`
- `club_helper_documents_pkey`
- `club_helper_documents_remove_after_idx`
- `club_helper_documents_type_idx`
- `club_helper_file_removals_org_created_idx`
- `club_helper_file_removals_pkey`
- `club_helper_match_rejections_b_idx`
- `club_helper_match_rejections_pair_key`
- `club_helper_match_rejections_pkey`
- `club_helper_reminders_once`
- `club_helper_reminders_org_idx`
- `club_helper_reminders_pkey`
- `club_helper_role_names_org_name_key`
- `club_helper_role_names_pkey`
- `club_helper_roles_helper_idx`
- `club_helper_roles_org_id_idx`
- `club_helper_roles_pkey`
- `club_helper_roles_role_name_idx`
- `club_helper_roles_source_key`
- `club_helpers_joined_into_idx`
- `club_helpers_org_email_key`
- `club_helpers_org_user_key`
- `club_helpers_pkey`
- `club_helpers_user_idx`
- `club_people_settings_pkey`
- `club_trophy_line_dismissals_org_idx`
- `club_trophy_line_dismissals_pkey`

### Only in PROD (0)
_none_

### Definition changed (2)
- `notifications_org_needs_attention_idx`
  - dev: `CREATE INDEX notifications_org_needs_attention_idx ON public.notifications USING btree (org_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'event_team_take_off_request'::text, 'event_withdraw_request'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
  - prod: `CREATE INDEX notifications_org_needs_attention_idx ON public.notifications USING btree (org_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'event_withdraw_request'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
- `notifications_user_needs_attention_idx`
  - dev: `CREATE INDEX notifications_user_needs_attention_idx ON public.notifications USING btree (user_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'event_team_take_off_request'::text, 'event_withdraw_request'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
  - prod: `CREATE INDEX notifications_user_needs_attention_idx ON public.notifications USING btree (user_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'event_withdraw_request'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`

## Constraints (PK / UNIQUE / FK)
### Only in DEV (81)
- `club_document_types.club_document_types_created_by_fkey`
- `club_document_types.club_document_types_org_id_fkey`
- `club_document_types.club_document_types_pkey`
- `club_event_payment_marks.club_event_payment_marks_team_entry_id_fkey`
- `club_event_payments.club_event_payments_rep_team_id_fkey`
- `club_event_payments.club_event_payments_team_budget_category_id_fkey`
- `club_event_payments.club_event_payments_team_budget_item_id_fkey`
- `club_event_payments.club_event_payments_team_carried_by_program_year_id_fkey`
- `club_event_payments.club_event_payments_team_program_year_id_fkey`
- `club_event_payments.club_event_payments_team_sent_by_fkey`
- `club_event_refunds.club_event_refunds_team_entry_id_fkey`
- `club_event_signup_people.club_event_signup_people_request_id_fkey`
- `club_event_signup_people.club_event_signup_people_roster_player_id_fkey`
- `club_event_signup_people.club_event_signup_people_staff_user_id_fkey`
- `club_event_signups.club_event_signups_rep_team_id_fkey`
- `club_event_signups.club_event_signups_sent_by_fkey`
- `club_event_team_bill_pays.club_event_team_bill_pays_carried_by_program_year_id_fkey`
- `club_event_team_bill_pays.club_event_team_bill_pays_org_id_fkey`
- `club_event_team_bill_pays.club_event_team_bill_pays_payment_id_fkey`
- `club_event_team_bill_pays.club_event_team_bill_pays_pkey`
- `club_event_team_bill_pays.club_event_team_bill_pays_received_mark_id_fkey`
- `club_event_team_bill_pays.club_event_team_bill_pays_sent_by_fkey`
- `club_event_team_bill_versions.club_event_team_bill_versions_org_id_fkey`
- `club_event_team_bill_versions.club_event_team_bill_versions_payment_id_fkey`
- `club_event_team_bill_versions.club_event_team_bill_versions_payment_id_version_key`
- `club_event_team_bill_versions.club_event_team_bill_versions_pkey`
- `club_event_team_notices.club_event_team_notices_event_id_fkey`
- `club_event_team_notices.club_event_team_notices_org_id_fkey`
- `club_event_team_notices.club_event_team_notices_pkey`
- `club_event_team_notices.club_event_team_notices_rep_team_id_fkey`
- `club_event_team_requests.club_event_team_requests_answered_by_fkey`
- `club_event_team_requests.club_event_team_requests_asked_by_fkey`
- `club_event_team_requests.club_event_team_requests_credit_note_id_fkey`
- `club_event_team_requests.club_event_team_requests_event_id_fkey`
- `club_event_team_requests.club_event_team_requests_org_id_fkey`
- `club_event_team_requests.club_event_team_requests_payment_id_fkey`
- `club_event_team_requests.club_event_team_requests_pkey`
- `club_event_team_requests.club_event_team_requests_refund_id_fkey`
- `club_event_team_requests.club_event_team_requests_signup_id_fkey`
- `club_helper_documents.club_helper_documents_helper_id_fkey`
- `club_helper_documents.club_helper_documents_org_id_fkey`
- `club_helper_documents.club_helper_documents_pkey`
- `club_helper_documents.club_helper_documents_recorded_by_fkey`
- `club_helper_documents.club_helper_documents_superseded_by_fkey`
- `club_helper_documents.club_helper_documents_type_id_fkey`
- `club_helper_file_removals.club_helper_file_removals_pkey`
- `club_helper_match_rejections.club_helper_match_rejections_helper_a_id_fkey`
- `club_helper_match_rejections.club_helper_match_rejections_helper_b_id_fkey`
- `club_helper_match_rejections.club_helper_match_rejections_org_id_fkey`
- `club_helper_match_rejections.club_helper_match_rejections_pkey`
- `club_helper_match_rejections.club_helper_match_rejections_rejected_by_fkey`
- `club_helper_reminders.club_helper_reminders_document_id_fkey`
- `club_helper_reminders.club_helper_reminders_once`
- `club_helper_reminders.club_helper_reminders_org_id_fkey`
- `club_helper_reminders.club_helper_reminders_pkey`
- `club_helper_role_names.club_helper_role_names_created_by_fkey`
- `club_helper_role_names.club_helper_role_names_org_id_fkey`
- `club_helper_role_names.club_helper_role_names_pkey`
- `club_helper_roles.club_helper_roles_created_by_fkey`
- `club_helper_roles.club_helper_roles_ended_by_fkey`
- `club_helper_roles.club_helper_roles_helper_id_fkey`
- `club_helper_roles.club_helper_roles_league_season_id_fkey`
- `club_helper_roles.club_helper_roles_league_team_id_fkey`
- `club_helper_roles.club_helper_roles_org_id_fkey`
- `club_helper_roles.club_helper_roles_pkey`
- `club_helper_roles.club_helper_roles_rep_team_id_fkey`
- `club_helper_roles.club_helper_roles_role_name_id_fkey`
- `club_helpers.club_helpers_created_by_fkey`
- `club_helpers.club_helpers_joined_by_fkey`
- `club_helpers.club_helpers_joined_into_fkey`
- `club_helpers.club_helpers_org_id_fkey`
- `club_helpers.club_helpers_pkey`
- `club_helpers.club_helpers_user_id_fkey`
- `club_people_settings.club_people_settings_org_id_fkey`
- `club_people_settings.club_people_settings_pkey`
- `club_people_settings.club_people_settings_updated_by_fkey`
- `club_trophy_line_dismissals.club_trophy_line_dismissals_org_id_fkey`
- `club_trophy_line_dismissals.club_trophy_line_dismissals_pkey`
- `club_trophy_line_dismissals.club_trophy_line_dismissals_tournament_id_fkey`
- `teams.teams_contact_cleared_by_fkey`
- `tournament_archives.tournament_archives_taken_off_by_fkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (78)
- `club_document_types.club_document_types_lasts_months_check`
- `club_document_types.club_document_types_name_check`
- `club_event_credit_notes.club_event_credit_notes_team_shape`
- `club_event_payments.club_event_payments_team_billed_by_name_check`
- `club_event_payments.club_event_payments_team_name_check`
- `club_event_payments.club_event_payments_team_season_shape`
- `club_event_payments.club_event_payments_team_sent_shape`
- `club_event_payments.club_event_payments_team_shape`
- `club_event_payments.club_event_payments_team_version_shape`
- `club_event_signup_people.club_event_signup_people_pending_shape`
- `club_event_signup_people.club_event_signup_people_source_check`
- `club_event_signup_people.club_event_signup_people_source_shape`
- `club_event_signup_people.club_event_signup_people_taken_off`
- `club_event_signups.club_event_signups_kind_check`
- `club_event_signups.club_event_signups_saved_is_team`
- `club_event_signups.club_event_signups_team_changed_by_name_check`
- `club_event_signups.club_event_signups_team_shape`
- `club_event_signups.club_event_signups_team_states`
- `club_event_team_bill_pays.club_event_team_bill_pays_amount_cents_check`
- `club_event_team_bill_pays.club_event_team_bill_pays_back`
- `club_event_team_bill_pays.club_event_team_bill_pays_moved`
- `club_event_team_bill_pays.club_event_team_bill_pays_received_method_check`
- `club_event_team_bill_pays.club_event_team_bill_pays_received_whole`
- `club_event_team_bill_pays.club_event_team_bill_pays_sent_by_name_check`
- `club_event_team_bill_pays.club_event_team_bill_pays_sent_method_check`
- `club_event_team_bill_pays.club_event_team_bill_pays_sent_reference_check`
- `club_event_team_bill_pays.club_event_team_bill_pays_sent_whole`
- `club_event_team_bill_versions.club_event_team_bill_versions_added_adults_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_added_children_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_adult_cents_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_adult_count_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_by_name_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_change_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_child_cents_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_child_count_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_off_adults_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_off_children_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_total_cents_check`
- `club_event_team_bill_versions.club_event_team_bill_versions_version_check`
- `club_event_team_requests.club_event_team_requests_answered`
- `club_event_team_requests.club_event_team_requests_answered_by_name_check`
- `club_event_team_requests.club_event_team_requests_asked_by_name_check`
- `club_event_team_requests.club_event_team_requests_lowered_cents_check`
- `club_event_team_requests.club_event_team_requests_off_adults_check`
- `club_event_team_requests.club_event_team_requests_off_children_check`
- `club_event_team_requests.club_event_team_requests_state_check`
- `club_events.club_events_who_signs_up_check`
- `club_helper_documents.club_helper_documents_expires_after_received`
- `club_helper_documents.club_helper_documents_file_name_check`
- `club_helper_documents.club_helper_documents_file_path_check`
- `club_helper_documents.club_helper_documents_file_shape`
- `club_helper_documents.club_helper_documents_file_size_check`
- `club_helper_documents.club_helper_documents_file_type_check`
- `club_helper_documents.club_helper_documents_not_its_own_renewal`
- `club_helper_documents.club_helper_documents_recorded_by_name_check`
- `club_helper_match_rejections.club_helper_match_rejections_ordered`
- `club_helper_reminders.club_helper_reminders_milestone_check`
- `club_helper_role_names.club_helper_role_names_name_check`
- `club_helper_roles.club_helper_roles_added_by_name_check`
- `club_helper_roles.club_helper_roles_ends_after_start`
- `club_helper_roles.club_helper_roles_role_label_check`
- `club_helper_roles.club_helper_roles_season_label_check`
- `club_helper_roles.club_helper_roles_source_check`
- `club_helper_roles.club_helper_roles_source_shape`
- `club_helper_roles.club_helper_roles_team_label_check`
- `club_helper_roles.club_helper_roles_title_check`
- `club_helpers.club_helpers_added_by_name_check`
- `club_helpers.club_helpers_email_check`
- `club_helpers.club_helpers_first_name_check`
- `club_helpers.club_helpers_join_shape`
- `club_helpers.club_helpers_last_name_check`
- `club_helpers.club_helpers_not_joined_into_itself`
- `club_people_settings.club_people_settings_due_soon_days_check`
- `club_people_settings.club_people_settings_file_clock_check`
- `rep_program_years.rep_program_years_team_name_len`
- `teams.teams_contact_cleared_by_name_check`
- `tournament_archives.tournament_archives_taken_off_who_needs_when`

### CHECK only in PROD (0)
_none_

