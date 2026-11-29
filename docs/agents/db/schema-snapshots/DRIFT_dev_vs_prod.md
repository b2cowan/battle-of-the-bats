# Dev vs Prod — structural drift

**Generated:** 2026-11-29 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 410 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 15 | 0 | — |
| Columns | 167 | 0 | 0 |
| Indexes | 73 | 0 | 2 |
| Constraints | 81 | 0 | — |
| RLS / CHECK | 71 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (15)
- `club_event_addresses`
- `club_event_listings`
- `club_events`
- `club_schedule_slot_events`
- `club_schedule_trade_slots`
- `club_schedule_trades`
- `league_practice_rules`
- `photo_answers`
- `photo_placements`
- `photo_send_refusals`
- `photo_staff_requests`
- `photo_storage_removals`
- `photo_subjects`
- `photos`
- `policy_notice_sends`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (167)
- `club_event_addresses.created_at`
- `club_event_addresses.event_id`
- `club_event_addresses.org_id`
- `club_event_addresses.slug`
- `club_event_listings.created_at`
- `club_event_listings.division_id`
- `club_event_listings.event_id`
- `club_event_listings.id`
- `club_event_listings.org_id`
- `club_event_listings.rep_team_id`
- `club_event_listings.scope`
- `club_event_listings.season_id`
- `club_events.about`
- `club_events.all_day`
- `club_events.cancelled_at`
- `club_events.created_at`
- `club_events.created_by`
- `club_events.end_time`
- `club_events.ends_on`
- `club_events.id`
- `club_events.kind`
- `club_events.location`
- `club_events.location_address`
- `club_events.name`
- `club_events.org_id`
- `club_events.org_venue_id`
- `club_events.shown_to`
- `club_events.start_time`
- `club_events.starts_on`
- `club_events.updated_at`
- `club_schedule_slot_events.created_at`
- `club_schedule_slot_events.event_id`
- `club_schedule_slot_events.org_id`
- `club_schedule_slot_events.slot_id`
- `club_schedule_slots.let_go_by_event`
- `club_schedule_trade_slots.cents`
- `club_schedule_trade_slots.ends_at`
- `club_schedule_trade_slots.event_id`
- `club_schedule_trade_slots.id`
- `club_schedule_trade_slots.is_open`
- `club_schedule_trade_slots.org_id`
- `club_schedule_trade_slots.priced_minutes`
- `club_schedule_trade_slots.side`
- `club_schedule_trade_slots.slot_id`
- `club_schedule_trade_slots.slot_teams`
- `club_schedule_trade_slots.starts_at`
- `club_schedule_trade_slots.team_id`
- `club_schedule_trade_slots.trade_id`
- `club_schedule_trade_slots.week`
- `club_schedule_trades.asked_team_id`
- `club_schedule_trades.cadence`
- `club_schedule_trades.closed_at`
- `club_schedule_trades.closed_by`
- `club_schedule_trades.ended_reason`
- `club_schedule_trades.id`
- `club_schedule_trades.lapses_at`
- `club_schedule_trades.note`
- `club_schedule_trades.offered_at`
- `club_schedule_trades.offered_by`
- `club_schedule_trades.offering_team_id`
- `club_schedule_trades.org_id`
- `club_schedule_trades.schedule_id`
- `club_schedule_trades.state`
- `club_schedules.coach_trades_on`
- `league_practice_rules.org_id`
- `league_practice_rules.same_time`
- `league_practice_rules.season_id`
- `league_practice_rules.updated_at`
- `league_practice_rules.updated_by`
- `league_practice_rules.version`
- `photo_answers.answer`
- `photo_answers.created_at`
- `photo_answers.guardian_email`
- `photo_answers.id`
- `photo_answers.league_registration_id`
- `photo_answers.org_id`
- `photo_answers.recorded_by_kind`
- `photo_answers.recorded_by_user_id`
- `photo_answers.roster_player_id`
- `photo_answers.seq`
- `photo_answers.tryout_registration_id`
- `photo_answers.words_shown`
- `photo_answers.words_version`
- `photo_answers.written_guardian_name`
- `photo_answers.written_on`
- `photo_placements.chosen_at`
- `photo_placements.chosen_by`
- `photo_placements.id`
- `photo_placements.org_id`
- `photo_placements.photo_id`
- `photo_placements.place`
- `photo_placements.program_year_id`
- `photo_placements.taken_down_answer_id`
- `photo_placements.taken_down_at`
- `photo_placements.taken_down_by`
- `photo_placements.taken_down_source`
- `photo_placements.taken_off_at`
- `photo_placements.taken_off_by`
- `photo_placements.team_id`
- `photo_send_refusals.created_at`
- `photo_send_refusals.id`
- `photo_send_refusals.org_id`
- `photo_send_refusals.photo_count`
- `photo_send_refusals.seen_at`
- `photo_send_refusals.seen_by`
- `photo_send_refusals.team_id`
- `photo_send_refusals.user_id`
- `photo_staff_requests.club_settled_at`
- `photo_staff_requests.club_settled_by`
- `photo_staff_requests.id`
- `photo_staff_requests.org_id`
- `photo_staff_requests.parent_wrote_on`
- `photo_staff_requests.photo_id`
- `photo_staff_requests.placement_id`
- `photo_staff_requests.put_back_at`
- `photo_staff_requests.put_back_by_email`
- `photo_staff_requests.put_back_reason`
- `photo_staff_requests.taken_off_at`
- `photo_staff_requests.taken_off_by_email`
- `photo_staff_requests.taken_off_reason`
- `photo_staff_requests.told_at`
- `photo_staff_requests.told_by_email`
- `photo_staff_requests.told_reason`
- `photo_staff_requests.urgent`
- `photo_storage_removals.created_at`
- `photo_storage_removals.org_id`
- `photo_storage_removals.path`
- `photo_subjects.added_at`
- `photo_subjects.added_by`
- `photo_subjects.id`
- `photo_subjects.org_id`
- `photo_subjects.photo_id`
- `photo_subjects.roster_player_id`
- `photo_subjects.unticked_at`
- `photo_subjects.unticked_by`
- `photos.clear_after`
- `photos.created_at`
- `photos.decided_at`
- `photos.decided_by`
- `photos.event_label`
- `photos.event_on`
- `photos.height`
- `photos.id`
- `photos.label`
- `photos.no_one_recognizable_at`
- `photos.no_one_recognizable_by`
- `photos.no_one_recognizable_version`
- `photos.org_id`
- `photos.program_year_id`
- `photos.removed_at`
- `photos.removed_by`
- `photos.rep_team_event_id`
- `photos.sender_tick_at`
- `photos.sender_tick_version`
- `photos.sent_by_staff_membership_id`
- `photos.sent_by_user_id`
- `photos.state`
- `photos.storage_path`
- `photos.team_id`
- `photos.tournament_registration_id`
- `photos.width`
- `policy_notice_sends.claimed_at`
- `policy_notice_sends.documents`
- `policy_notice_sends.effective_on`
- `policy_notice_sends.notice_key`
- `policy_notice_sends.sent_at`
- `policy_notice_sends.user_id`

### Only in PROD (0)
_none_

### Type/nullability/default changed (0)
_none_

## Indexes
### Only in DEV (73)
- `club_event_addresses_one_per_event`
- `club_event_addresses_pkey`
- `club_event_listings_division_idx`
- `club_event_listings_one`
- `club_event_listings_org_idx`
- `club_event_listings_pkey`
- `club_event_listings_season_idx`
- `club_event_listings_team_idx`
- `club_events_org_days_idx`
- `club_events_pkey`
- `club_events_venue_idx`
- `club_schedule_slot_events_event_idx`
- `club_schedule_slot_events_org_idx`
- `club_schedule_slot_events_pkey`
- `club_schedule_trade_slots_event_idx`
- `club_schedule_trade_slots_one_open_event`
- `club_schedule_trade_slots_one_open_slot`
- `club_schedule_trade_slots_one_per_side`
- `club_schedule_trade_slots_org_idx`
- `club_schedule_trade_slots_pkey`
- `club_schedule_trade_slots_slot_idx`
- `club_schedule_trade_slots_team_idx`
- `club_schedule_trades_asked_idx`
- `club_schedule_trades_closed_by_idx`
- `club_schedule_trades_lapses_idx`
- `club_schedule_trades_offered_by_idx`
- `club_schedule_trades_offering_idx`
- `club_schedule_trades_org_idx`
- `club_schedule_trades_pkey`
- `club_schedule_trades_schedule_idx`
- `league_practice_rules_org_idx`
- `league_practice_rules_pkey`
- `photo_answers_league_idx`
- `photo_answers_org_idx`
- `photo_answers_pkey`
- `photo_answers_roster_idx`
- `photo_answers_tryout_idx`
- `photo_placements_answer_idx`
- `photo_placements_one_banner`
- `photo_placements_one_team_photo`
- `photo_placements_org_idx`
- `photo_placements_photo_idx`
- `photo_placements_pkey`
- `photo_placements_team_season_idx`
- `photo_send_refusals_created_idx`
- `photo_send_refusals_org_idx`
- `photo_send_refusals_pkey`
- `photo_send_refusals_seen_by_idx`
- `photo_send_refusals_team_idx`
- `photo_send_refusals_user_idx`
- `photo_staff_requests_org_idx`
- `photo_staff_requests_photo_idx`
- `photo_staff_requests_pkey`
- `photo_staff_requests_placement_id_key`
- `photo_staff_requests_settled_by_idx`
- `photo_storage_removals_created_idx`
- `photo_storage_removals_org_idx`
- `photo_storage_removals_pkey`
- `photo_subjects_one_counted_per_player`
- `photo_subjects_org_idx`
- `photo_subjects_photo_idx`
- `photo_subjects_pkey`
- `photo_subjects_roster_idx`
- `photos_clear_idx`
- `photos_event_idx`
- `photos_org_state_idx`
- `photos_pkey`
- `photos_season_idx`
- `photos_staff_idx`
- `photos_storage_path_key`
- `photos_team_season_idx`
- `photos_trip_idx`
- `policy_notice_sends_pkey`

### Only in PROD (0)
_none_

### Definition changed (2)
- `notifications_org_needs_attention_idx`
  - dev: `CREATE INDEX notifications_org_needs_attention_idx ON public.notifications USING btree (org_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'debit_returned'::text, 'debit_reversed'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
  - prod: `CREATE INDEX notifications_org_needs_attention_idx ON public.notifications USING btree (org_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'debit_returned'::text, 'debit_reversed'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
- `notifications_user_needs_attention_idx`
  - dev: `CREATE INDEX notifications_user_needs_attention_idx ON public.notifications USING btree (user_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'club_schedule_trade_offered'::text, 'debit_returned'::text, 'debit_reversed'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`
  - prod: `CREATE INDEX notifications_user_needs_attention_idx ON public.notifications USING btree (user_id, event_type) WHERE ((cleared_at IS NULL) AND (event_type = ANY (ARRAY['assistant_coach_approval_requested'::text, 'card_dispute_lost'::text, 'card_disputed'::text, 'card_refund_failed'::text, 'card_refund_still_enrolled'::text, 'card_refund_unmatched'::text, 'card_refund_whose'::text, 'club_hand_back_asked'::text, 'club_hand_back_unasked'::text, 'club_payment_handed_off'::text, 'club_schedule_review'::text, 'debit_returned'::text, 'debit_reversed'::text, 'house_league_withdraw_request'::text, 'online_payment_not_recorded'::text, 'online_payment_over'::text, 'payment_failed'::text, 'payments_ending'::text, 'payments_terms_changed'::text, 'payouts_need_attention'::text, 'sponsor_refund_to_finish'::text, 'sponsor_refund_twice'::text, 'team_coach_payment_reminder'::text, 'team_money_sent'::text, 'team_move_requested'::text, 'team_no_show'::text, 'team_request_filed'::text, 'team_request_holding_payout'::text])))`

## Constraints (PK / UNIQUE / FK)
### Only in DEV (81)
- `club_event_addresses.club_event_addresses_event_id_fkey`
- `club_event_addresses.club_event_addresses_org_id_fkey`
- `club_event_addresses.club_event_addresses_pkey`
- `club_event_listings.club_event_listings_division_id_fkey`
- `club_event_listings.club_event_listings_event_id_fkey`
- `club_event_listings.club_event_listings_org_id_fkey`
- `club_event_listings.club_event_listings_pkey`
- `club_event_listings.club_event_listings_rep_team_id_fkey`
- `club_event_listings.club_event_listings_season_id_fkey`
- `club_events.club_events_created_by_fkey`
- `club_events.club_events_org_id_fkey`
- `club_events.club_events_org_venue_id_fkey`
- `club_events.club_events_pkey`
- `club_schedule_slot_events.club_schedule_slot_events_event_id_fkey`
- `club_schedule_slot_events.club_schedule_slot_events_org_id_fkey`
- `club_schedule_slot_events.club_schedule_slot_events_pkey`
- `club_schedule_slot_events.club_schedule_slot_events_slot_id_fkey`
- `club_schedule_trade_slots.club_schedule_trade_slots_one_per_side`
- `club_schedule_trade_slots.club_schedule_trade_slots_org_id_fkey`
- `club_schedule_trade_slots.club_schedule_trade_slots_pkey`
- `club_schedule_trade_slots.club_schedule_trade_slots_slot_id_fkey`
- `club_schedule_trade_slots.club_schedule_trade_slots_team_id_fkey`
- `club_schedule_trade_slots.club_schedule_trade_slots_trade_id_fkey`
- `club_schedule_trades.club_schedule_trades_asked_team_id_fkey`
- `club_schedule_trades.club_schedule_trades_closed_by_fkey`
- `club_schedule_trades.club_schedule_trades_offered_by_fkey`
- `club_schedule_trades.club_schedule_trades_offering_team_id_fkey`
- `club_schedule_trades.club_schedule_trades_org_id_fkey`
- `club_schedule_trades.club_schedule_trades_pkey`
- `club_schedule_trades.club_schedule_trades_schedule_id_fkey`
- `league_practice_rules.league_practice_rules_org_id_fkey`
- `league_practice_rules.league_practice_rules_pkey`
- `league_practice_rules.league_practice_rules_season_id_fkey`
- `league_practice_rules.league_practice_rules_updated_by_fkey`
- `photo_answers.photo_answers_league_registration_id_fkey`
- `photo_answers.photo_answers_org_id_fkey`
- `photo_answers.photo_answers_pkey`
- `photo_answers.photo_answers_recorded_by_user_id_fkey`
- `photo_answers.photo_answers_roster_player_id_fkey`
- `photo_answers.photo_answers_tryout_registration_id_fkey`
- `photo_placements.photo_placements_chosen_by_fkey`
- `photo_placements.photo_placements_org_id_fkey`
- `photo_placements.photo_placements_photo_id_fkey`
- `photo_placements.photo_placements_pkey`
- `photo_placements.photo_placements_program_year_id_fkey`
- `photo_placements.photo_placements_taken_down_answer_id_fkey`
- `photo_placements.photo_placements_taken_down_by_fkey`
- `photo_placements.photo_placements_taken_off_by_fkey`
- `photo_placements.photo_placements_team_id_fkey`
- `photo_send_refusals.photo_send_refusals_org_id_fkey`
- `photo_send_refusals.photo_send_refusals_pkey`
- `photo_send_refusals.photo_send_refusals_seen_by_fkey`
- `photo_send_refusals.photo_send_refusals_team_id_fkey`
- `photo_send_refusals.photo_send_refusals_user_id_fkey`
- `photo_staff_requests.photo_staff_requests_club_settled_by_fkey`
- `photo_staff_requests.photo_staff_requests_org_id_fkey`
- `photo_staff_requests.photo_staff_requests_photo_id_fkey`
- `photo_staff_requests.photo_staff_requests_pkey`
- `photo_staff_requests.photo_staff_requests_placement_id_fkey`
- `photo_staff_requests.photo_staff_requests_placement_id_key`
- `photo_storage_removals.photo_storage_removals_pkey`
- `photo_subjects.photo_subjects_added_by_fkey`
- `photo_subjects.photo_subjects_org_id_fkey`
- `photo_subjects.photo_subjects_photo_id_fkey`
- `photo_subjects.photo_subjects_pkey`
- `photo_subjects.photo_subjects_roster_player_id_fkey`
- `photo_subjects.photo_subjects_unticked_by_fkey`
- `photos.photos_decided_by_fkey`
- `photos.photos_no_one_recognizable_by_fkey`
- `photos.photos_org_id_fkey`
- `photos.photos_pkey`
- `photos.photos_program_year_id_fkey`
- `photos.photos_removed_by_fkey`
- `photos.photos_rep_team_event_id_fkey`
- `photos.photos_sent_by_staff_membership_id_fkey`
- `photos.photos_sent_by_user_id_fkey`
- `photos.photos_storage_path_key`
- `photos.photos_team_id_fkey`
- `photos.photos_tournament_registration_id_fkey`
- `policy_notice_sends.policy_notice_sends_pkey`
- `policy_notice_sends.policy_notice_sends_user_id_fkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (71)
- `club_event_addresses.club_event_addresses_slug_shape`
- `club_event_listings.club_event_listings_scope_check`
- `club_event_listings.club_event_listings_shape`
- `club_events.club_events_about_check`
- `club_events.club_events_days_run_forward`
- `club_events.club_events_kind_check`
- `club_events.club_events_location_address_check`
- `club_events.club_events_location_check`
- `club_events.club_events_name_check`
- `club_events.club_events_shown_to_check`
- `club_events.club_events_time_shape`
- `club_schedule_slots.club_schedule_slots_let_go_by_event_len`
- `club_schedule_trade_slots.club_schedule_trade_slots_figure`
- `club_schedule_trade_slots.club_schedule_trade_slots_side`
- `club_schedule_trade_slots.club_schedule_trade_slots_teams`
- `club_schedule_trade_slots.club_schedule_trade_slots_times`
- `club_schedule_trade_slots.club_schedule_trade_slots_week`
- `club_schedule_trades.club_schedule_trades_cadence`
- `club_schedule_trades.club_schedule_trades_ended_reason`
- `club_schedule_trades.club_schedule_trades_note_len`
- `club_schedule_trades.club_schedule_trades_state`
- `club_schedule_trades.club_schedule_trades_two_teams`
- `club_schedule_trades.club_schedule_trades_whole`
- `league_practice_rules.league_practice_rules_same_time_check`
- `league_practice_rules.league_practice_rules_version_check`
- `photo_answers.photo_answers_answer_check`
- `photo_answers.photo_answers_club_record_is_written`
- `photo_answers.photo_answers_guardian_email_check`
- `photo_answers.photo_answers_one_subject`
- `photo_answers.photo_answers_recorded_by_kind_check`
- `photo_answers.photo_answers_roster_place_is_club_recorded`
- `photo_answers.photo_answers_words_shown_check`
- `photo_answers.photo_answers_words_version_check`
- `photo_answers.photo_answers_written_guardian_name_check`
- `photo_placements.photo_placements_answer_shape`
- `photo_placements.photo_placements_place_check`
- `photo_placements.photo_placements_place_shape`
- `photo_placements.photo_placements_taken_down_shape`
- `photo_placements.photo_placements_taken_down_source_check`
- `photo_placements.photo_placements_taken_off_shape`
- `photo_send_refusals.photo_send_refusals_photo_count_check`
- `photo_send_refusals.photo_send_refusals_seen_shape`
- `photo_staff_requests.photo_staff_requests_put_back_by_email_check`
- `photo_staff_requests.photo_staff_requests_put_back_reason_check`
- `photo_staff_requests.photo_staff_requests_put_back_shape`
- `photo_staff_requests.photo_staff_requests_settled_shape`
- `photo_staff_requests.photo_staff_requests_taken_off_by_email_check`
- `photo_staff_requests.photo_staff_requests_taken_off_reason_check`
- `photo_staff_requests.photo_staff_requests_taken_off_shape`
- `photo_staff_requests.photo_staff_requests_told_by_email_check`
- `photo_staff_requests.photo_staff_requests_told_reason_check`
- `photo_staff_requests.photo_staff_requests_urgent_is_taken_off`
- `photo_subjects.photo_subjects_untick_has_when`
- `photos.photos_decided_has_when`
- `photos.photos_event_label_check`
- `photos.photos_game_and_trip_need_a_team`
- `photos.photos_height_check`
- `photos.photos_label_check`
- `photos.photos_no_one_recognizable_version_check`
- `photos.photos_no_team_is_unrecognizable`
- `photos.photos_removed_has_when`
- `photos.photos_sender_tick_together`
- `photos.photos_sender_tick_version_check`
- `photos.photos_state_check`
- `photos.photos_storage_path_check`
- `photos.photos_team_and_season_together`
- `photos.photos_team_photo_has_sender_tick`
- `photos.photos_width_check`
- `policy_notice_sends.policy_notice_sends_documents_check`
- `policy_notice_sends.policy_notice_sends_key_is_its_date`
- `policy_notice_sends.policy_notice_sends_notice_key_check`

### CHECK only in PROD (0)
_none_

