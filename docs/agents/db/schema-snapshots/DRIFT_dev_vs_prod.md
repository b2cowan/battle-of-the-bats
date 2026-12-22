# Dev vs Prod — structural drift

**Generated:** 2026-12-22 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 431 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 14 | 0 | — |
| Columns | 190 | 0 | 1 |
| Indexes | 69 | 0 | 0 |
| Constraints | 80 | 0 | — |
| RLS / CHECK | 72 | 1 | 0 (RLS state) |
| Access rules | 0 | 0 | 0 |

## Tables
### Only in DEV (14)
- `club_camp_health_openings`
- `club_camp_here`
- `club_camp_money_words`
- `club_camp_payment_shares`
- `club_camp_payments`
- `club_camp_receipts`
- `club_camp_record_lines`
- `club_camp_records`
- `club_camp_refund_parts`
- `club_camp_refund_shares`
- `club_camp_refunds`
- `club_camp_staff`
- `club_camp_staff_sessions`
- `club_camp_withdraw_requests`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (190)
- `club_camp_child_sessions.deposit_cents`
- `club_camp_health_openings.child_id`
- `club_camp_health_openings.event_id`
- `club_camp_health_openings.id`
- `club_camp_health_openings.opened_as`
- `club_camp_health_openings.opened_at`
- `club_camp_health_openings.opened_by`
- `club_camp_health_openings.opened_by_name`
- `club_camp_health_openings.org_id`
- `club_camp_health_openings.session_id`
- `club_camp_health_openings.signup_id`
- `club_camp_here.child_session_id`
- `club_camp_here.day`
- `club_camp_here.org_id`
- `club_camp_here.set_at`
- `club_camp_here.set_by`
- `club_camp_money_words.category_id`
- `club_camp_money_words.created_at`
- `club_camp_money_words.fees_item_id`
- `club_camp_money_words.org_id`
- `club_camp_money_words.processing_item_id`
- `club_camp_payment_shares.amount_cents`
- `club_camp_payment_shares.fee_cents`
- `club_camp_payment_shares.fee_tax_cents`
- `club_camp_payment_shares.line_id`
- `club_camp_payment_shares.org_id`
- `club_camp_payment_shares.payment_id`
- `club_camp_payment_shares.tax_cents`
- `club_camp_payments.amount_cents`
- `club_camp_payments.by_name`
- `club_camp_payments.by_user`
- `club_camp_payments.copy_emailed_at`
- `club_camp_payments.cost_entry_id`
- `club_camp_payments.created_at`
- `club_camp_payments.fee_cents`
- `club_camp_payments.fee_entry_id`
- `club_camp_payments.fee_payer`
- `club_camp_payments.fee_tax_cents`
- `club_camp_payments.fees_entry_id`
- `club_camp_payments.id`
- `club_camp_payments.method`
- `club_camp_payments.online_payment_id`
- `club_camp_payments.open_until`
- `club_camp_payments.org_id`
- `club_camp_payments.paid_on`
- `club_camp_payments.record_id`
- `club_camp_payments.reference`
- `club_camp_payments.reversal_entry_ids`
- `club_camp_payments.state`
- `club_camp_payments.tax_cents`
- `club_camp_payments.tax_entry_id`
- `club_camp_payments.undone_at`
- `club_camp_payments.undone_by_name`
- `club_camp_payments.updated_at`
- `club_camp_payments.what`
- `club_camp_payments.won_entry_ids`
- `club_camp_receipts.body`
- `club_camp_receipts.child_key`
- `club_camp_receipts.created_at`
- `club_camp_receipts.id`
- `club_camp_receipts.issued_on`
- `club_camp_receipts.org_id`
- `club_camp_receipts.record_id`
- `club_camp_receipts.total_cents`
- `club_camp_receipts.version`
- `club_camp_record_lines.child_key`
- `club_camp_record_lines.child_name`
- `club_camp_record_lines.child_position`
- `club_camp_record_lines.child_session_id`
- `club_camp_record_lines.closed_at`
- `club_camp_record_lines.created_at`
- `club_camp_record_lines.id`
- `club_camp_record_lines.org_id`
- `club_camp_record_lines.record_id`
- `club_camp_record_lines.session_first`
- `club_camp_record_lines.session_last`
- `club_camp_record_lines.session_name`
- `club_camp_records.camp_ends_on`
- `club_camp_records.camp_kind`
- `club_camp_records.camp_name`
- `club_camp_records.camp_starts_on`
- `club_camp_records.contact_email`
- `club_camp_records.contact_name`
- `club_camp_records.created_at`
- `club_camp_records.event_id`
- `club_camp_records.id`
- `club_camp_records.link_version`
- `club_camp_records.names_cleared_at`
- `club_camp_records.org_id`
- `club_camp_records.overnight`
- `club_camp_records.ref`
- `club_camp_records.refund_fixed_line`
- `club_camp_records.refund_policy`
- `club_camp_records.seller_address`
- `club_camp_records.seller_name`
- `club_camp_records.signup_gone_on`
- `club_camp_records.signup_id`
- `club_camp_records.tax_class`
- `club_camp_records.tax_name`
- `club_camp_records.tax_number`
- `club_camp_records.tax_rate_bp`
- `club_camp_records.updated_at`
- `club_camp_refund_parts.amount_cents`
- `club_camp_refund_parts.cost_entry_id`
- `club_camp_refund_parts.created_at`
- `club_camp_refund_parts.failure_reason`
- `club_camp_refund_parts.failure_told_at`
- `club_camp_refund_parts.fee_cents`
- `club_camp_refund_parts.fee_entry_id`
- `club_camp_refund_parts.fee_tax_cents`
- `club_camp_refund_parts.fees_entry_id`
- `club_camp_refund_parts.id`
- `club_camp_refund_parts.livemode`
- `club_camp_refund_parts.method`
- `club_camp_refund_parts.online_payment_id`
- `club_camp_refund_parts.org_id`
- `club_camp_refund_parts.payment_id`
- `club_camp_refund_parts.refund_id`
- `club_camp_refund_parts.refunded_on`
- `club_camp_refund_parts.settled_at`
- `club_camp_refund_parts.status`
- `club_camp_refund_parts.stripe_refund_id`
- `club_camp_refund_parts.tax_cents`
- `club_camp_refund_parts.tax_entry_id`
- `club_camp_refund_shares.amount_cents`
- `club_camp_refund_shares.fee_cents`
- `club_camp_refund_shares.fee_tax_cents`
- `club_camp_refund_shares.line_id`
- `club_camp_refund_shares.org_id`
- `club_camp_refund_shares.part_id`
- `club_camp_refund_shares.tax_cents`
- `club_camp_refunds.amount_cents`
- `club_camp_refunds.by_name`
- `club_camp_refunds.by_user`
- `club_camp_refunds.created_at`
- `club_camp_refunds.family_told_at`
- `club_camp_refunds.fee_cents`
- `club_camp_refunds.id`
- `club_camp_refunds.note_body`
- `club_camp_refunds.note_issued_on`
- `club_camp_refunds.note_number`
- `club_camp_refunds.org_id`
- `club_camp_refunds.owed_again`
- `club_camp_refunds.reason`
- `club_camp_refunds.record_id`
- `club_camp_refunds.request_id`
- `club_camp_refunds.settled_at`
- `club_camp_staff.accepted_at`
- `club_camp_staff.added_by`
- `club_camp_staff.club_age_at`
- `club_camp_staff.club_age_by`
- `club_camp_staff.created_at`
- `club_camp_staff.email`
- `club_camp_staff.event_id`
- `club_camp_staff.expires_at`
- `club_camp_staff.helper_id`
- `club_camp_staff.id`
- `club_camp_staff.invite_failed_at`
- `club_camp_staff.invited_at`
- `club_camp_staff.invited_by`
- `club_camp_staff.kind`
- `club_camp_staff.org_id`
- `club_camp_staff.removed_at`
- `club_camp_staff.removed_by`
- `club_camp_staff.self_age_at`
- `club_camp_staff.token_hash`
- `club_camp_staff.updated_at`
- `club_camp_staff.user_id`
- `club_camp_staff_sessions.created_at`
- `club_camp_staff_sessions.org_id`
- `club_camp_staff_sessions.session_id`
- `club_camp_staff_sessions.staff_id`
- `club_camp_withdraw_requests.answer_note`
- `club_camp_withdraw_requests.answered_at`
- `club_camp_withdraw_requests.answered_by`
- `club_camp_withdraw_requests.answered_by_name`
- `club_camp_withdraw_requests.asked_at`
- `club_camp_withdraw_requests.club_told_at`
- `club_camp_withdraw_requests.family_told_at`
- `club_camp_withdraw_requests.id`
- `club_camp_withdraw_requests.line_ids`
- `club_camp_withdraw_requests.org_id`
- `club_camp_withdraw_requests.record_id`
- `club_camp_withdraw_requests.state`
- `club_event_sessions.deposit_cents`
- `club_form_questions.instructor_sees`
- `club_helpers.parent_email`
- `club_helpers.under_18`
- `online_payments.club_camp_payment_id`
- `org_venues.province`

### Only in PROD (0)
_none_

### Type/nullability/default changed (1)
- `club_helpers.email` — dev: `text|text|YES|` | prod: `text|text|NO|`

## Indexes
### Only in DEV (69)
- `club_camp_health_openings_by_idx`
- `club_camp_health_openings_child_idx`
- `club_camp_health_openings_event_idx`
- `club_camp_health_openings_org_idx`
- `club_camp_health_openings_pkey`
- `club_camp_health_openings_session_idx`
- `club_camp_health_openings_signup_idx`
- `club_camp_here_org_idx`
- `club_camp_here_pkey`
- `club_camp_here_set_by_idx`
- `club_camp_money_words_category_idx`
- `club_camp_money_words_fees_idx`
- `club_camp_money_words_pkey`
- `club_camp_money_words_processing_idx`
- `club_camp_payment_shares_line_idx`
- `club_camp_payment_shares_org_idx`
- `club_camp_payment_shares_pkey`
- `club_camp_payments_by_user_idx`
- `club_camp_payments_one_open`
- `club_camp_payments_online_payment_id_key`
- `club_camp_payments_org_idx`
- `club_camp_payments_pkey`
- `club_camp_payments_record_idx`
- `club_camp_receipts_org_idx`
- `club_camp_receipts_pkey`
- `club_camp_receipts_version_uniq`
- `club_camp_record_lines_child_session_id_key`
- `club_camp_record_lines_org_idx`
- `club_camp_record_lines_pkey`
- `club_camp_record_lines_record_idx`
- `club_camp_records_email_idx`
- `club_camp_records_event_idx`
- `club_camp_records_org_idx`
- `club_camp_records_pkey`
- `club_camp_records_signup_id_key`
- `club_camp_refund_parts_online_idx`
- `club_camp_refund_parts_org_idx`
- `club_camp_refund_parts_payment_idx`
- `club_camp_refund_parts_pkey`
- `club_camp_refund_parts_refund_idx`
- `club_camp_refund_parts_stripe_uniq`
- `club_camp_refund_shares_line_idx`
- `club_camp_refund_shares_org_idx`
- `club_camp_refund_shares_pkey`
- `club_camp_refunds_by_idx`
- `club_camp_refunds_note_uniq`
- `club_camp_refunds_org_idx`
- `club_camp_refunds_pkey`
- `club_camp_refunds_record_idx`
- `club_camp_refunds_request_idx`
- `club_camp_staff_added_by_idx`
- `club_camp_staff_club_age_by_idx`
- `club_camp_staff_helper_idx`
- `club_camp_staff_invited_by_idx`
- `club_camp_staff_live_uniq`
- `club_camp_staff_org_idx`
- `club_camp_staff_pkey`
- `club_camp_staff_removed_by_idx`
- `club_camp_staff_sessions_org_idx`
- `club_camp_staff_sessions_pkey`
- `club_camp_staff_sessions_session_idx`
- `club_camp_staff_token_uniq`
- `club_camp_staff_user_idx`
- `club_camp_withdraw_requests_by_idx`
- `club_camp_withdraw_requests_one_open`
- `club_camp_withdraw_requests_org_idx`
- `club_camp_withdraw_requests_pkey`
- `club_camp_withdraw_requests_record_idx`
- `online_payments_one_per_camp_payment`

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (80)
- `club_camp_health_openings.club_camp_health_openings_child_id_fkey`
- `club_camp_health_openings.club_camp_health_openings_event_id_fkey`
- `club_camp_health_openings.club_camp_health_openings_opened_by_fkey`
- `club_camp_health_openings.club_camp_health_openings_org_id_fkey`
- `club_camp_health_openings.club_camp_health_openings_pkey`
- `club_camp_health_openings.club_camp_health_openings_session_id_fkey`
- `club_camp_health_openings.club_camp_health_openings_signup_id_fkey`
- `club_camp_here.club_camp_here_child_session_id_fkey`
- `club_camp_here.club_camp_here_org_id_fkey`
- `club_camp_here.club_camp_here_pkey`
- `club_camp_here.club_camp_here_set_by_fkey`
- `club_camp_money_words.club_camp_money_words_category_id_fkey`
- `club_camp_money_words.club_camp_money_words_fees_item_id_fkey`
- `club_camp_money_words.club_camp_money_words_org_id_fkey`
- `club_camp_money_words.club_camp_money_words_pkey`
- `club_camp_money_words.club_camp_money_words_processing_item_id_fkey`
- `club_camp_payment_shares.club_camp_payment_shares_line_id_fkey`
- `club_camp_payment_shares.club_camp_payment_shares_org_id_fkey`
- `club_camp_payment_shares.club_camp_payment_shares_payment_id_fkey`
- `club_camp_payment_shares.club_camp_payment_shares_pkey`
- `club_camp_payments.club_camp_payments_by_user_fkey`
- `club_camp_payments.club_camp_payments_cost_entry_id_fkey`
- `club_camp_payments.club_camp_payments_fee_entry_id_fkey`
- `club_camp_payments.club_camp_payments_fees_entry_id_fkey`
- `club_camp_payments.club_camp_payments_online_payment_id_fkey`
- `club_camp_payments.club_camp_payments_online_payment_id_key`
- `club_camp_payments.club_camp_payments_org_id_fkey`
- `club_camp_payments.club_camp_payments_pkey`
- `club_camp_payments.club_camp_payments_record_id_fkey`
- `club_camp_payments.club_camp_payments_tax_entry_id_fkey`
- `club_camp_receipts.club_camp_receipts_org_id_fkey`
- `club_camp_receipts.club_camp_receipts_pkey`
- `club_camp_receipts.club_camp_receipts_record_id_fkey`
- `club_camp_receipts.club_camp_receipts_version_uniq`
- `club_camp_record_lines.club_camp_record_lines_child_session_id_fkey`
- `club_camp_record_lines.club_camp_record_lines_child_session_id_key`
- `club_camp_record_lines.club_camp_record_lines_org_id_fkey`
- `club_camp_record_lines.club_camp_record_lines_pkey`
- `club_camp_record_lines.club_camp_record_lines_record_id_fkey`
- `club_camp_records.club_camp_records_event_id_fkey`
- `club_camp_records.club_camp_records_org_id_fkey`
- `club_camp_records.club_camp_records_pkey`
- `club_camp_records.club_camp_records_signup_id_fkey`
- `club_camp_records.club_camp_records_signup_id_key`
- `club_camp_refund_parts.club_camp_refund_parts_cost_entry_id_fkey`
- `club_camp_refund_parts.club_camp_refund_parts_fee_entry_id_fkey`
- `club_camp_refund_parts.club_camp_refund_parts_fees_entry_id_fkey`
- `club_camp_refund_parts.club_camp_refund_parts_online_payment_id_fkey`
- `club_camp_refund_parts.club_camp_refund_parts_org_id_fkey`
- `club_camp_refund_parts.club_camp_refund_parts_payment_id_fkey`
- `club_camp_refund_parts.club_camp_refund_parts_pkey`
- `club_camp_refund_parts.club_camp_refund_parts_refund_id_fkey`
- `club_camp_refund_parts.club_camp_refund_parts_tax_entry_id_fkey`
- `club_camp_refund_shares.club_camp_refund_shares_line_id_fkey`
- `club_camp_refund_shares.club_camp_refund_shares_org_id_fkey`
- `club_camp_refund_shares.club_camp_refund_shares_part_id_fkey`
- `club_camp_refund_shares.club_camp_refund_shares_pkey`
- `club_camp_refunds.club_camp_refunds_by_user_fkey`
- `club_camp_refunds.club_camp_refunds_org_id_fkey`
- `club_camp_refunds.club_camp_refunds_pkey`
- `club_camp_refunds.club_camp_refunds_record_id_fkey`
- `club_camp_refunds.club_camp_refunds_request_id_fkey`
- `club_camp_staff.club_camp_staff_added_by_fkey`
- `club_camp_staff.club_camp_staff_club_age_by_fkey`
- `club_camp_staff.club_camp_staff_event_id_fkey`
- `club_camp_staff.club_camp_staff_helper_id_fkey`
- `club_camp_staff.club_camp_staff_invited_by_fkey`
- `club_camp_staff.club_camp_staff_org_id_fkey`
- `club_camp_staff.club_camp_staff_pkey`
- `club_camp_staff.club_camp_staff_removed_by_fkey`
- `club_camp_staff.club_camp_staff_user_id_fkey`
- `club_camp_staff_sessions.club_camp_staff_sessions_org_id_fkey`
- `club_camp_staff_sessions.club_camp_staff_sessions_pkey`
- `club_camp_staff_sessions.club_camp_staff_sessions_session_id_fkey`
- `club_camp_staff_sessions.club_camp_staff_sessions_staff_id_fkey`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_answered_by_fkey`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_org_id_fkey`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_pkey`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_record_id_fkey`
- `online_payments.online_payments_club_camp_payment_id_fkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (72)
- `club_camp_child_sessions.club_camp_child_sessions_deposit_cents_check`
- `club_camp_health_openings.club_camp_health_openings_instructor`
- `club_camp_health_openings.club_camp_health_openings_opened_as_check`
- `club_camp_health_openings.club_camp_health_openings_opened_by_name_check`
- `club_camp_payment_shares.club_camp_payment_shares_amount_cents_check`
- `club_camp_payment_shares.club_camp_payment_shares_fee_cents_check`
- `club_camp_payment_shares.club_camp_payment_shares_fee_tax_cents_check`
- `club_camp_payment_shares.club_camp_payment_shares_tax_cents_check`
- `club_camp_payments.club_camp_payments_amount_cents_check`
- `club_camp_payments.club_camp_payments_by_name_check`
- `club_camp_payments.club_camp_payments_check`
- `club_camp_payments.club_camp_payments_check1`
- `club_camp_payments.club_camp_payments_fee_cents_check`
- `club_camp_payments.club_camp_payments_fee_payer_check`
- `club_camp_payments.club_camp_payments_method_check`
- `club_camp_payments.club_camp_payments_online`
- `club_camp_payments.club_camp_payments_paid`
- `club_camp_payments.club_camp_payments_reference_check`
- `club_camp_payments.club_camp_payments_state_check`
- `club_camp_payments.club_camp_payments_undone_by_name_check`
- `club_camp_payments.club_camp_payments_what_check`
- `club_camp_receipts.club_camp_receipts_body_check`
- `club_camp_receipts.club_camp_receipts_total_cents_check`
- `club_camp_receipts.club_camp_receipts_version_check`
- `club_camp_record_lines.club_camp_record_lines_child_name_check`
- `club_camp_record_lines.club_camp_record_lines_session_name_check`
- `club_camp_records.club_camp_records_camp_kind_check`
- `club_camp_records.club_camp_records_camp_name_check`
- `club_camp_records.club_camp_records_contact_email_check`
- `club_camp_records.club_camp_records_contact_name_check`
- `club_camp_records.club_camp_records_ref_check`
- `club_camp_records.club_camp_records_refund_fixed_line_check`
- `club_camp_records.club_camp_records_refund_policy_check`
- `club_camp_records.club_camp_records_seller_address_check`
- `club_camp_records.club_camp_records_seller_name_check`
- `club_camp_records.club_camp_records_tax`
- `club_camp_records.club_camp_records_tax_class_check`
- `club_camp_records.club_camp_records_tax_name_check`
- `club_camp_records.club_camp_records_tax_number_check`
- `club_camp_records.club_camp_records_tax_rate_bp_check`
- `club_camp_refund_parts.club_camp_refund_parts_amount_cents_check`
- `club_camp_refund_parts.club_camp_refund_parts_failure_reason_check`
- `club_camp_refund_parts.club_camp_refund_parts_fee_cents_check`
- `club_camp_refund_parts.club_camp_refund_parts_fee_tax_cents_check`
- `club_camp_refund_parts.club_camp_refund_parts_method_check`
- `club_camp_refund_parts.club_camp_refund_parts_settled`
- `club_camp_refund_parts.club_camp_refund_parts_status_check`
- `club_camp_refund_parts.club_camp_refund_parts_tax_cents_check`
- `club_camp_refund_shares.club_camp_refund_shares_amount_cents_check`
- `club_camp_refund_shares.club_camp_refund_shares_fee_cents_check`
- `club_camp_refund_shares.club_camp_refund_shares_fee_tax_cents_check`
- `club_camp_refund_shares.club_camp_refund_shares_tax_cents_check`
- `club_camp_refunds.club_camp_refunds_amount_cents_check`
- `club_camp_refunds.club_camp_refunds_by_name_check`
- `club_camp_refunds.club_camp_refunds_fee_cents_check`
- `club_camp_refunds.club_camp_refunds_note_body_check`
- `club_camp_refunds.club_camp_refunds_note_number_check`
- `club_camp_refunds.club_camp_refunds_reason_check`
- `club_camp_staff.club_camp_staff_accepted`
- `club_camp_staff.club_camp_staff_email_check`
- `club_camp_staff.club_camp_staff_helper_is_a_name`
- `club_camp_staff.club_camp_staff_instructor_shape`
- `club_camp_staff.club_camp_staff_kind_check`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_answer_note_check`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_answered`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_answered_by_name_check`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_line_ids_check`
- `club_camp_withdraw_requests.club_camp_withdraw_requests_state_check`
- `club_event_sessions.club_event_sessions_deposit`
- `club_helpers.club_helpers_parent_email_shape`
- `club_helpers.club_helpers_under_18_shape`
- `org_venues.org_venues_province_code`

### CHECK only in PROD (1)
- `club_events.club_events_rest_due_with_deposit`

## Access rules (each rule, by what it does)
### Only in DEV (0)
_none_

### Only in PROD (0)
_none_

### Rule changed (0)
_none_

