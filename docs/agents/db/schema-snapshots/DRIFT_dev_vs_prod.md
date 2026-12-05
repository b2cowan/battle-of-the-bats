# Dev vs Prod — structural drift

**Generated:** 2026-12-05 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 400 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 12 | 0 | — |
| Columns | 185 | 0 | 1 |
| Indexes | 54 | 1 | 2 |
| Constraints | 59 | 0 | — |
| RLS / CHECK | 76 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (12)
- `club_event_credit_notes`
- `club_event_moves`
- `club_event_receipts`
- `club_event_withdraw_requests`
- `club_sponsor_counting`
- `club_sponsor_counts`
- `club_sponsor_deal_places`
- `news_instagram_staff_requests`
- `news_posts`
- `news_settings`
- `rep_age_groups`
- `rep_team_labels`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (185)
- `club_event_credit_notes.amount_cents`
- `club_event_credit_notes.cancelled_at`
- `club_event_credit_notes.created_at`
- `club_event_credit_notes.emailed_at`
- `club_event_credit_notes.event_moved_from`
- `club_event_credit_notes.event_name`
- `club_event_credit_notes.event_starts_on`
- `club_event_credit_notes.fee_cents`
- `club_event_credit_notes.fee_tax_cents`
- `club_event_credit_notes.id`
- `club_event_credit_notes.issued_on`
- `club_event_credit_notes.number`
- `club_event_credit_notes.org_id`
- `club_event_credit_notes.paid_on`
- `club_event_credit_notes.payer_name`
- `club_event_credit_notes.payment_id`
- `club_event_credit_notes.ref`
- `club_event_credit_notes.refund_id`
- `club_event_credit_notes.seller_name`
- `club_event_credit_notes.seq`
- `club_event_credit_notes.stands_paid_cents`
- `club_event_credit_notes.tax_cents`
- `club_event_credit_notes.tax_name`
- `club_event_credit_notes.tax_number`
- `club_event_credit_notes.tax_rate_bp`
- `club_event_moves.created_at`
- `club_event_moves.event_id`
- `club_event_moves.from_all_day`
- `club_event_moves.from_end_time`
- `club_event_moves.from_ends_on`
- `club_event_moves.from_location`
- `club_event_moves.from_location_address`
- `club_event_moves.from_start_time`
- `club_event_moves.from_starts_on`
- `club_event_moves.from_venue_id`
- `club_event_moves.id`
- `club_event_moves.moved_at`
- `club_event_moves.moved_by`
- `club_event_moves.moved_by_name`
- `club_event_moves.org_id`
- `club_event_moves.to_all_day`
- `club_event_moves.to_end_time`
- `club_event_moves.to_ends_on`
- `club_event_moves.to_location`
- `club_event_moves.to_location_address`
- `club_event_moves.to_start_time`
- `club_event_moves.to_starts_on`
- `club_event_moves.to_venue_id`
- `club_event_payments.moved_at`
- `club_event_payments.paid_at`
- `club_event_payments.received_again_at`
- `club_event_receipts.body`
- `club_event_receipts.created_at`
- `club_event_receipts.id`
- `club_event_receipts.issued_on`
- `club_event_receipts.org_id`
- `club_event_receipts.payment_id`
- `club_event_receipts.refund_id`
- `club_event_receipts.total_cents`
- `club_event_receipts.version`
- `club_event_refunds.by_hand_at`
- `club_event_refunds.by_hand_method`
- `club_event_refunds.emailed_at`
- `club_event_refunds.fee_back_cents`
- `club_event_refunds.fee_entry_id`
- `club_event_refunds.fee_tax_cents`
- `club_event_refunds.marked_at`
- `club_event_refunds.marked_by`
- `club_event_refunds.marked_by_name`
- `club_event_refunds.rail`
- `club_event_refunds.slow_told_at`
- `club_event_refunds.started_by`
- `club_event_refunds.started_by_name`
- `club_event_refunds.tax_back_cents`
- `club_event_refunds.tax_entry_id`
- `club_event_refunds.tickets_cents`
- `club_event_refunds.tickets_entry_id`
- `club_event_refunds.tickets_tax_cents`
- `club_event_refunds.voided_at`
- `club_event_refunds.whole`
- `club_event_signup_people.withdraw_request_id`
- `club_event_signup_people.withdrawn_at`
- `club_event_signups.taken_off_by_name`
- `club_event_withdraw_requests.adult_count`
- `club_event_withdraw_requests.answered_at`
- `club_event_withdraw_requests.answered_by`
- `club_event_withdraw_requests.answered_by_name`
- `club_event_withdraw_requests.asked_at`
- `club_event_withdraw_requests.child_count`
- `club_event_withdraw_requests.closed_by`
- `club_event_withdraw_requests.created_at`
- `club_event_withdraw_requests.everyone`
- `club_event_withdraw_requests.fee_ticked`
- `club_event_withdraw_requests.id`
- `club_event_withdraw_requests.kind`
- `club_event_withdraw_requests.org_id`
- `club_event_withdraw_requests.payment_id`
- `club_event_withdraw_requests.refund_id`
- `club_event_withdraw_requests.reminded_at`
- `club_event_withdraw_requests.signup_id`
- `club_event_withdraw_requests.state`
- `club_events.end_time_changed_at`
- `club_sponsor_counting.began_on`
- `club_sponsor_counting.org_id`
- `club_sponsor_counts.day`
- `club_sponsor_counts.kind`
- `club_sponsor_counts.n`
- `club_sponsor_counts.org_id`
- `club_sponsor_counts.sponsor_id`
- `club_sponsor_counts.surface`
- `club_sponsor_counts.target_id`
- `club_sponsor_deal_places.created_at`
- `club_sponsor_deal_places.deal_id`
- `club_sponsor_deal_places.id`
- `club_sponsor_deal_places.org_id`
- `club_sponsor_deal_places.place_kind`
- `club_sponsor_deal_places.position`
- `club_sponsor_deal_places.target_id`
- `club_sponsor_deal_places.target_name`
- `club_sponsorship_packages.places`
- `news_instagram_staff_requests.id`
- `news_instagram_staff_requests.instagram_code`
- `news_instagram_staff_requests.news_post_id`
- `news_instagram_staff_requests.org_id`
- `news_instagram_staff_requests.parent_wrote_on`
- `news_instagram_staff_requests.put_back_at`
- `news_instagram_staff_requests.put_back_by_email`
- `news_instagram_staff_requests.put_back_reason`
- `news_instagram_staff_requests.taken_off_at`
- `news_instagram_staff_requests.taken_off_by_email`
- `news_instagram_staff_requests.taken_off_reason`
- `news_instagram_staff_requests.told_at`
- `news_instagram_staff_requests.told_by_email`
- `news_instagram_staff_requests.told_reason`
- `news_instagram_staff_requests.urgent`
- `news_posts.created_at`
- `news_posts.created_by`
- `news_posts.details`
- `news_posts.edited_at`
- `news_posts.edited_by`
- `news_posts.first_seen_at`
- `news_posts.headline`
- `news_posts.id`
- `news_posts.kind`
- `news_posts.link_nobody_said_no_at`
- `news_posts.link_nobody_said_no_version`
- `news_posts.link_own_post_at`
- `news_posts.link_own_post_version`
- `news_posts.link_url`
- `news_posts.names_player_confirmed_at`
- `news_posts.names_player_confirmed_by`
- `news_posts.org_id`
- `news_posts.own_line`
- `news_posts.posted_at`
- `news_posts.posted_by`
- `news_posts.source_division_id`
- `news_posts.source_event_id`
- `news_posts.source_program_year_id`
- `news_posts.state`
- `news_posts.taken_down_at`
- `news_posts.taken_down_by`
- `news_posts.taken_down_reason`
- `news_settings.org_id`
- `news_settings.spots_on`
- `news_settings.tryouts_on`
- `news_settings.updated_at`
- `news_settings.updated_by`
- `news_settings.wins_auto_on`
- `news_settings.wins_auto_on_at`
- `organization_members.runs_rep_groups`
- `organizations.age_groups_checked_at`
- `photo_placements.position`
- `photo_placements.post_id`
- `rep_age_groups.created_at`
- `rep_age_groups.id`
- `rep_age_groups.name`
- `rep_age_groups.oldest_age`
- `rep_age_groups.org_id`
- `rep_age_groups.youngest_age`
- `rep_team_labels.created_at`
- `rep_team_labels.display_order`
- `rep_team_labels.id`
- `rep_team_labels.name`
- `rep_team_labels.org_id`
- `rep_teams.label_id`

### Only in PROD (0)
_none_

### Type/nullability/default changed (1)
- `club_event_refunds.online_payment_id` — dev: `uuid|uuid|YES|` | prod: `uuid|uuid|NO|`

## Indexes
### Only in DEV (54)
- `club_event_credit_notes_live_uniq`
- `club_event_credit_notes_org_id_number_key`
- `club_event_credit_notes_org_idx`
- `club_event_credit_notes_payment_id_seq_key`
- `club_event_credit_notes_pkey`
- `club_event_moves_event_idx`
- `club_event_moves_org_idx`
- `club_event_moves_pkey`
- `club_event_payments_org_ref_uniq`
- `club_event_receipts_org_idx`
- `club_event_receipts_payment_id_version_key`
- `club_event_receipts_pkey`
- `club_event_receipts_refund_idx`
- `club_event_refunds_club_uniq`
- `club_event_refunds_open_idx`
- `club_event_refunds_withdraw_uniq`
- `club_event_signup_people_withdraw_idx`
- `club_event_withdraw_requests_open_uniq`
- `club_event_withdraw_requests_org_idx`
- `club_event_withdraw_requests_pkey`
- `club_event_withdraw_requests_refund_idx`
- `club_event_withdraw_requests_signup_idx`
- `club_sponsor_counting_pkey`
- `club_sponsor_counts_one_row`
- `club_sponsor_counts_org_idx`
- `club_sponsor_deal_places_once`
- `club_sponsor_deal_places_order`
- `club_sponsor_deal_places_pkey`
- `club_sponsor_deal_places_target_idx`
- `club_sponsor_places_deal_once`
- `idx_rep_teams_label_id`
- `news_instagram_staff_requests_one_open`
- `news_instagram_staff_requests_org_idx`
- `news_instagram_staff_requests_pkey`
- `news_instagram_staff_requests_post_idx`
- `news_posts_created_by_idx`
- `news_posts_edited_by_idx`
- `news_posts_names_player_confirmed_by_idx`
- `news_posts_one_per_division`
- `news_posts_one_per_game`
- `news_posts_one_per_tryout`
- `news_posts_org_idx`
- `news_posts_pkey`
- `news_posts_posted_by_idx`
- `news_posts_taken_down_by_idx`
- `news_settings_pkey`
- `news_settings_updated_by_idx`
- `photo_placements_one_per_post`
- `photo_placements_post_idx`
- `rep_age_groups_no_overlap`
- `rep_age_groups_org_name_key`
- `rep_age_groups_pkey`
- `rep_team_labels_org_name_key`
- `rep_team_labels_pkey`

### Only in PROD (1)
- `club_sponsor_places_one_per_deal`

### Definition changed (2)
- `notifications_org_needs_attention_idx`
  - dev: `CREATE INDEX notifications_org_needs_attention_idx ON public.notifications USING btree (org_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'event_withdraw_request'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
  - prod: `CREATE INDEX notifications_org_needs_attention_idx ON public.notifications USING btree (org_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
- `notifications_user_needs_attention_idx`
  - dev: `CREATE INDEX notifications_user_needs_attention_idx ON public.notifications USING btree (user_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'event_withdraw_request'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
  - prod: `CREATE INDEX notifications_user_needs_attention_idx ON public.notifications USING btree (user_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'club_schedule_trade_owed'::text, 'debit_returned'::text, 'debit_reversed'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`

## Constraints (PK / UNIQUE / FK)
### Only in DEV (59)
- `club_event_credit_notes.club_event_credit_notes_org_id_fkey`
- `club_event_credit_notes.club_event_credit_notes_org_id_number_key`
- `club_event_credit_notes.club_event_credit_notes_payment_id_fkey`
- `club_event_credit_notes.club_event_credit_notes_payment_id_seq_key`
- `club_event_credit_notes.club_event_credit_notes_pkey`
- `club_event_credit_notes.club_event_credit_notes_refund_id_fkey`
- `club_event_moves.club_event_moves_event_id_fkey`
- `club_event_moves.club_event_moves_moved_by_fkey`
- `club_event_moves.club_event_moves_org_id_fkey`
- `club_event_moves.club_event_moves_pkey`
- `club_event_receipts.club_event_receipts_org_id_fkey`
- `club_event_receipts.club_event_receipts_payment_id_fkey`
- `club_event_receipts.club_event_receipts_payment_id_version_key`
- `club_event_receipts.club_event_receipts_pkey`
- `club_event_receipts.club_event_receipts_refund_id_fkey`
- `club_event_refunds.club_event_refunds_fee_entry_id_fkey`
- `club_event_refunds.club_event_refunds_marked_by_fkey`
- `club_event_refunds.club_event_refunds_started_by_fkey`
- `club_event_refunds.club_event_refunds_tax_entry_id_fkey`
- `club_event_refunds.club_event_refunds_tickets_entry_id_fkey`
- `club_event_signup_people.club_event_signup_people_withdraw_request_id_fkey`
- `club_event_withdraw_requests.club_event_withdraw_requests_answered_by_fkey`
- `club_event_withdraw_requests.club_event_withdraw_requests_org_id_fkey`
- `club_event_withdraw_requests.club_event_withdraw_requests_payment_id_fkey`
- `club_event_withdraw_requests.club_event_withdraw_requests_pkey`
- `club_event_withdraw_requests.club_event_withdraw_requests_refund_id_fkey`
- `club_event_withdraw_requests.club_event_withdraw_requests_signup_id_fkey`
- `club_sponsor_counting.club_sponsor_counting_org_id_fkey`
- `club_sponsor_counting.club_sponsor_counting_pkey`
- `club_sponsor_counts.club_sponsor_counts_one_row`
- `club_sponsor_counts.club_sponsor_counts_org_id_fkey`
- `club_sponsor_counts.club_sponsor_counts_sponsor_id_fkey`
- `club_sponsor_deal_places.club_sponsor_deal_places_deal_id_fkey`
- `club_sponsor_deal_places.club_sponsor_deal_places_once`
- `club_sponsor_deal_places.club_sponsor_deal_places_order`
- `club_sponsor_deal_places.club_sponsor_deal_places_org_id_fkey`
- `club_sponsor_deal_places.club_sponsor_deal_places_pkey`
- `news_instagram_staff_requests.news_instagram_staff_requests_news_post_id_fkey`
- `news_instagram_staff_requests.news_instagram_staff_requests_org_id_fkey`
- `news_instagram_staff_requests.news_instagram_staff_requests_pkey`
- `news_posts.news_posts_created_by_fkey`
- `news_posts.news_posts_edited_by_fkey`
- `news_posts.news_posts_names_player_confirmed_by_fkey`
- `news_posts.news_posts_org_id_fkey`
- `news_posts.news_posts_pkey`
- `news_posts.news_posts_posted_by_fkey`
- `news_posts.news_posts_source_division_id_fkey`
- `news_posts.news_posts_source_event_id_fkey`
- `news_posts.news_posts_source_program_year_id_fkey`
- `news_posts.news_posts_taken_down_by_fkey`
- `news_settings.news_settings_org_id_fkey`
- `news_settings.news_settings_pkey`
- `news_settings.news_settings_updated_by_fkey`
- `photo_placements.photo_placements_post_id_fkey`
- `rep_age_groups.rep_age_groups_org_id_fkey`
- `rep_age_groups.rep_age_groups_pkey`
- `rep_team_labels.rep_team_labels_org_id_fkey`
- `rep_team_labels.rep_team_labels_pkey`
- `rep_teams.rep_teams_label_id_fkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (76)
- `club_event_credit_notes.club_event_credit_notes_amount_cents_check`
- `club_event_credit_notes.club_event_credit_notes_check`
- `club_event_credit_notes.club_event_credit_notes_check1`
- `club_event_credit_notes.club_event_credit_notes_fee_cents_check`
- `club_event_credit_notes.club_event_credit_notes_number_check`
- `club_event_credit_notes.club_event_credit_notes_seq_check`
- `club_event_credit_notes.club_event_credit_notes_stands_paid_cents_check`
- `club_event_credit_notes.club_event_credit_notes_tax_name_check`
- `club_event_credit_notes.club_event_credit_notes_tax_number_check`
- `club_event_credit_notes.club_event_credit_notes_tax_rate_bp_check`
- `club_event_moves.club_event_moves_moved_by_name_check`
- `club_event_receipts.club_event_receipts_body_check`
- `club_event_receipts.club_event_receipts_total_cents_check`
- `club_event_receipts.club_event_receipts_version_check`
- `club_event_refunds.club_event_refunds_by_hand_method_check`
- `club_event_refunds.club_event_refunds_fee_back_cents_check`
- `club_event_refunds.club_event_refunds_fee_tax_cents_check`
- `club_event_refunds.club_event_refunds_marked_by_name_check`
- `club_event_refunds.club_event_refunds_rail_check`
- `club_event_refunds.club_event_refunds_shape`
- `club_event_refunds.club_event_refunds_started_by_name_check`
- `club_event_refunds.club_event_refunds_tax_back_cents_check`
- `club_event_refunds.club_event_refunds_tickets_cents_check`
- `club_event_refunds.club_event_refunds_tickets_tax_cents_check`
- `club_event_signup_people.club_event_signup_people_withdrawn`
- `club_event_signups.club_event_signups_taken_off_by_name_check`
- `club_event_withdraw_requests.club_event_withdraw_requests_adult_count_check`
- `club_event_withdraw_requests.club_event_withdraw_requests_answered_by_name_check`
- `club_event_withdraw_requests.club_event_withdraw_requests_child_count_check`
- `club_event_withdraw_requests.club_event_withdraw_requests_closed_by_check`
- `club_event_withdraw_requests.club_event_withdraw_requests_kind_check`
- `club_event_withdraw_requests.club_event_withdraw_requests_shape`
- `club_event_withdraw_requests.club_event_withdraw_requests_state_check`
- `club_sponsor_counts.club_sponsor_counts_kind_check`
- `club_sponsor_counts.club_sponsor_counts_n_check`
- `club_sponsor_counts.club_sponsor_counts_surface_check`
- `club_sponsor_counts.club_sponsor_counts_target`
- `club_sponsor_deal_places.club_sponsor_deal_places_place_kind_check`
- `club_sponsor_deal_places.club_sponsor_deal_places_position_check`
- `club_sponsor_deal_places.club_sponsor_deal_places_target`
- `club_sponsor_deal_places.club_sponsor_deal_places_target_name_check`
- `club_sponsorship_packages.club_sponsorship_packages_places_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_instagram_code_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_put_back_by_email_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_put_back_reason_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_put_back_shape`
- `news_instagram_staff_requests.news_instagram_staff_requests_taken_off_by_email_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_taken_off_reason_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_taken_off_shape`
- `news_instagram_staff_requests.news_instagram_staff_requests_told_by_email_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_told_reason_check`
- `news_instagram_staff_requests.news_instagram_staff_requests_urgent_is_taken_off`
- `news_posts.news_posts_confirmed_has_when`
- `news_posts.news_posts_details_check`
- `news_posts.news_posts_down_has_why_and_when`
- `news_posts.news_posts_draft_is_a_club_post`
- `news_posts.news_posts_edited_has_when`
- `news_posts.news_posts_headline_check`
- `news_posts.news_posts_kind_check`
- `news_posts.news_posts_link_nobody_said_no_version_check`
- `news_posts.news_posts_link_own_post_version_check`
- `news_posts.news_posts_link_url_check`
- `news_posts.news_posts_nobody_said_no_with_instagram`
- `news_posts.news_posts_on_site_was_posted`
- `news_posts.news_posts_own_line_check`
- `news_posts.news_posts_own_post_tick_with_link`
- `news_posts.news_posts_reason_fits_kind`
- `news_posts.news_posts_source_fits_kind`
- `news_posts.news_posts_state_check`
- `news_posts.news_posts_taken_down_by_has_when`
- `news_posts.news_posts_taken_down_reason_check`
- `news_posts.news_posts_words_fit_kind`
- `news_settings.news_settings_wins_on_has_its_day`
- `rep_age_groups.rep_age_groups_ages_check`
- `rep_age_groups.rep_age_groups_name_check`
- `rep_team_labels.rep_team_labels_name_check`

### CHECK only in PROD (0)
_none_

