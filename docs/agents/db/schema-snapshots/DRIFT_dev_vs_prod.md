# Dev vs Prod — structural drift

**Generated:** 2026-12-10 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 380 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 10 | 0 | — |
| Columns | 162 | 0 | 0 |
| Indexes | 56 | 0 | 0 |
| Constraints | 65 | 0 | — |
| RLS / CHECK | 79 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (10)
- `club_event_team_notices`
- `club_helper_match_rejections`
- `club_helper_role_names`
- `club_helper_roles`
- `club_helpers`
- `club_people_settings`
- `club_site_staff_requests`
- `club_trophies`
- `club_trophy_offer_skips`
- `club_trophy_reports`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (162)
- `club_event_refunds.fee_returned_at`
- `club_event_signup_people.list_key`
- `club_event_signup_people.roster_player_id`
- `club_event_signup_people.source`
- `club_event_signup_people.staff_user_id`
- `club_event_signup_people.taken_off_at`
- `club_event_signups.kind`
- `club_event_signups.rep_team_id`
- `club_event_signups.sent_at`
- `club_event_signups.sent_by`
- `club_event_signups.sent_by_name`
- `club_event_signups.team_name`
- `club_event_team_notices.event_id`
- `club_event_team_notices.org_id`
- `club_event_team_notices.reminded_at`
- `club_event_team_notices.rep_team_id`
- `club_event_team_notices.told_at`
- `club_events.who_signs_up`
- `club_helper_match_rejections.helper_a_id`
- `club_helper_match_rejections.helper_b_id`
- `club_helper_match_rejections.id`
- `club_helper_match_rejections.org_id`
- `club_helper_match_rejections.rejected_at`
- `club_helper_match_rejections.rejected_by`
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
- `club_schedule_hand_back_slots.cancelled_before`
- `club_site_staff_requests.id`
- `club_site_staff_requests.item_kind`
- `club_site_staff_requests.news_post_id`
- `club_site_staff_requests.org_id`
- `club_site_staff_requests.parent_wrote_on`
- `club_site_staff_requests.put_back_at`
- `club_site_staff_requests.put_back_by_email`
- `club_site_staff_requests.put_back_reason`
- `club_site_staff_requests.taken_off_at`
- `club_site_staff_requests.taken_off_by_email`
- `club_site_staff_requests.taken_off_reason`
- `club_site_staff_requests.told_at`
- `club_site_staff_requests.told_by_email`
- `club_site_staff_requests.told_reason`
- `club_site_staff_requests.trophy_id`
- `club_site_staff_requests.trophy_league_team_id`
- `club_site_staff_requests.trophy_rep_team_id`
- `club_site_staff_requests.trophy_source_division_id`
- `club_site_staff_requests.trophy_source_event_id`
- `club_site_staff_requests.trophy_source_league_division_id`
- `club_site_staff_requests.urgent`
- `club_trophies.age_group`
- `club_trophies.confirmed_at`
- `club_trophies.confirmed_by`
- `club_trophies.created_at`
- `club_trophies.created_by`
- `club_trophies.edited_at`
- `club_trophies.edited_by`
- `club_trophies.event_level`
- `club_trophies.event_name`
- `club_trophies.fact_seen`
- `club_trophies.finish`
- `club_trophies.finish_text`
- `club_trophies.hidden_at`
- `club_trophies.hidden_by`
- `club_trophies.hidden_by_staff`
- `club_trophies.hidden_reason`
- `club_trophies.id`
- `club_trophies.league_team_id`
- `club_trophies.names_player_confirmed_at`
- `club_trophies.names_player_confirmed_by`
- `club_trophies.news_post_id`
- `club_trophies.org_id`
- `club_trophies.rep_team_id`
- `club_trophies.source`
- `club_trophies.source_division_id`
- `club_trophies.source_event_id`
- `club_trophies.source_league_division_id`
- `club_trophies.source_tournament_id`
- `club_trophies.state`
- `club_trophies.team_level`
- `club_trophies.team_name`
- `club_trophies.where_text`
- `club_trophies.won_on`
- `club_trophies.year`
- `club_trophy_offer_skips.division_id`
- `club_trophy_offer_skips.id`
- `club_trophy_offer_skips.league_division_id`
- `club_trophy_offer_skips.league_team_id`
- `club_trophy_offer_skips.org_id`
- `club_trophy_offer_skips.skipped_at`
- `club_trophy_offer_skips.skipped_by`
- `club_trophy_offer_skips.source`
- `club_trophy_offer_skips.team_id`
- `club_trophy_reports.answer`
- `club_trophy_reports.answered_at`
- `club_trophy_reports.answered_by`
- `club_trophy_reports.closed_at`
- `club_trophy_reports.closed_by`
- `club_trophy_reports.closed_how`
- `club_trophy_reports.club_reminded_at`
- `club_trophy_reports.club_reminded_by`
- `club_trophy_reports.created_at`
- `club_trophy_reports.event_id`
- `club_trophy_reports.finish_text`
- `club_trophy_reports.reminded_at`
- `club_trophy_reports.reopened_at`
- `league_divisions.game_minutes`
- `organization_members.limited_to_levels`
- `organizations.is_club_time_open`
- `rep_development_goal_reviews.shown_on`
- `rep_development_goal_reviews.shown_result`
- `rep_development_goal_reviews.shown_type_id`
- `rep_development_goal_reviews.shown_type_name`
- `rep_player_development_goals.shown_by_type_id`
- `rep_roster_players.leave_out_of_share_pictures`
- `rep_team_measurable_types.for_positions`
- `tournament_archives.champions`
- `tournament_archives.public_division_ids_at_delete`

### Only in PROD (0)
_none_

### Type/nullability/default changed (0)
_none_

## Indexes
### Only in DEV (56)
- `club_event_signup_people_list_key`
- `club_event_signups_one_per_team`
- `club_event_team_notices_org_idx`
- `club_event_team_notices_pkey`
- `club_helper_match_rejections_b_idx`
- `club_helper_match_rejections_pair_key`
- `club_helper_match_rejections_pkey`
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
- `club_site_staff_requests_one_open_post`
- `club_site_staff_requests_one_open_trophy`
- `club_site_staff_requests_open_trophy_org_idx`
- `club_site_staff_requests_org_idx`
- `club_site_staff_requests_pkey`
- `club_site_staff_requests_post_idx`
- `club_site_staff_requests_trophy_idx`
- `club_trophies_confirmed_by_idx`
- `club_trophies_created_by_idx`
- `club_trophies_edited_by_idx`
- `club_trophies_hidden_by_idx`
- `club_trophies_league_team_idx`
- `club_trophies_names_player_confirmed_by_idx`
- `club_trophies_news_post_idx`
- `club_trophies_one_per_league_team`
- `club_trophies_one_per_team_event`
- `club_trophies_one_per_tournament_team`
- `club_trophies_org_year_idx`
- `club_trophies_pkey`
- `club_trophies_rep_team_idx`
- `club_trophies_source_division_idx`
- `club_trophies_source_league_division_idx`
- `club_trophies_source_tournament_idx`
- `club_trophy_offer_skips_league_team_idx`
- `club_trophy_offer_skips_one_per_league_team`
- `club_trophy_offer_skips_one_per_tournament_team`
- `club_trophy_offer_skips_org_idx`
- `club_trophy_offer_skips_pkey`
- `club_trophy_offer_skips_skipped_by_idx`
- `club_trophy_offer_skips_team_idx`
- `club_trophy_reports_answered_by_idx`
- `club_trophy_reports_closed_by_idx`
- `club_trophy_reports_club_reminded_by_idx`
- `club_trophy_reports_pkey`
- `rep_player_development_goals_shown_by_idx`
- `rep_team_events_outside_tournament_end_idx`

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (65)
- `club_event_signup_people.club_event_signup_people_roster_player_id_fkey`
- `club_event_signup_people.club_event_signup_people_staff_user_id_fkey`
- `club_event_signups.club_event_signups_rep_team_id_fkey`
- `club_event_signups.club_event_signups_sent_by_fkey`
- `club_event_team_notices.club_event_team_notices_event_id_fkey`
- `club_event_team_notices.club_event_team_notices_org_id_fkey`
- `club_event_team_notices.club_event_team_notices_pkey`
- `club_event_team_notices.club_event_team_notices_rep_team_id_fkey`
- `club_helper_match_rejections.club_helper_match_rejections_helper_a_id_fkey`
- `club_helper_match_rejections.club_helper_match_rejections_helper_b_id_fkey`
- `club_helper_match_rejections.club_helper_match_rejections_org_id_fkey`
- `club_helper_match_rejections.club_helper_match_rejections_pkey`
- `club_helper_match_rejections.club_helper_match_rejections_rejected_by_fkey`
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
- `club_site_staff_requests.club_site_staff_requests_news_post_id_fkey`
- `club_site_staff_requests.club_site_staff_requests_org_id_fkey`
- `club_site_staff_requests.club_site_staff_requests_pkey`
- `club_site_staff_requests.club_site_staff_requests_trophy_id_fkey`
- `club_trophies.club_trophies_confirmed_by_fkey`
- `club_trophies.club_trophies_created_by_fkey`
- `club_trophies.club_trophies_edited_by_fkey`
- `club_trophies.club_trophies_hidden_by_fkey`
- `club_trophies.club_trophies_league_team_id_fkey`
- `club_trophies.club_trophies_names_player_confirmed_by_fkey`
- `club_trophies.club_trophies_news_post_id_fkey`
- `club_trophies.club_trophies_org_id_fkey`
- `club_trophies.club_trophies_pkey`
- `club_trophies.club_trophies_rep_team_id_fkey`
- `club_trophies.club_trophies_source_division_id_fkey`
- `club_trophies.club_trophies_source_event_id_fkey`
- `club_trophies.club_trophies_source_league_division_id_fkey`
- `club_trophies.club_trophies_source_tournament_id_fkey`
- `club_trophy_offer_skips.club_trophy_offer_skips_division_id_fkey`
- `club_trophy_offer_skips.club_trophy_offer_skips_league_division_id_fkey`
- `club_trophy_offer_skips.club_trophy_offer_skips_league_team_id_fkey`
- `club_trophy_offer_skips.club_trophy_offer_skips_org_id_fkey`
- `club_trophy_offer_skips.club_trophy_offer_skips_pkey`
- `club_trophy_offer_skips.club_trophy_offer_skips_skipped_by_fkey`
- `club_trophy_offer_skips.club_trophy_offer_skips_team_id_fkey`
- `club_trophy_reports.club_trophy_reports_answered_by_fkey`
- `club_trophy_reports.club_trophy_reports_closed_by_fkey`
- `club_trophy_reports.club_trophy_reports_club_reminded_by_fkey`
- `club_trophy_reports.club_trophy_reports_event_id_fkey`
- `club_trophy_reports.club_trophy_reports_pkey`
- `rep_player_development_goals.rep_player_development_goals_shown_by_type_fkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (79)
- `club_event_signup_people.club_event_signup_people_source_check`
- `club_event_signup_people.club_event_signup_people_source_shape`
- `club_event_signup_people.club_event_signup_people_taken_off`
- `club_event_signups.club_event_signups_kind_check`
- `club_event_signups.club_event_signups_saved_is_team`
- `club_event_signups.club_event_signups_team_shape`
- `club_event_signups.club_event_signups_team_states`
- `club_events.club_events_team_lists_free`
- `club_events.club_events_who_signs_up_check`
- `club_helper_match_rejections.club_helper_match_rejections_ordered`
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
- `club_site_staff_requests.club_site_staff_requests_identity_is_a_trophys`
- `club_site_staff_requests.club_site_staff_requests_item_kind_check`
- `club_site_staff_requests.club_site_staff_requests_pointer_fits_kind`
- `club_site_staff_requests.club_site_staff_requests_put_back_by_email_check`
- `club_site_staff_requests.club_site_staff_requests_put_back_reason_check`
- `club_site_staff_requests.club_site_staff_requests_put_back_shape`
- `club_site_staff_requests.club_site_staff_requests_taken_off_by_email_check`
- `club_site_staff_requests.club_site_staff_requests_taken_off_reason_check`
- `club_site_staff_requests.club_site_staff_requests_taken_off_shape`
- `club_site_staff_requests.club_site_staff_requests_told_by_email_check`
- `club_site_staff_requests.club_site_staff_requests_told_reason_check`
- `club_trophies.club_trophies_age_group_check`
- `club_trophies.club_trophies_confirmed_has_when`
- `club_trophies.club_trophies_edited_has_when`
- `club_trophies.club_trophies_event_level_check`
- `club_trophies.club_trophies_event_name_check`
- `club_trophies.club_trophies_fact_seen_check`
- `club_trophies.club_trophies_fact_seen_fits_source`
- `club_trophies.club_trophies_fact_seen_shape`
- `club_trophies.club_trophies_finish_check`
- `club_trophies.club_trophies_finish_text_check`
- `club_trophies.club_trophies_finish_text_only_for_other`
- `club_trophies.club_trophies_hidden_by_has_when`
- `club_trophies.club_trophies_hidden_has_why_and_when`
- `club_trophies.club_trophies_hidden_reason_check`
- `club_trophies.club_trophies_source_check`
- `club_trophies.club_trophies_source_ids_fit_source`
- `club_trophies.club_trophies_staff_marker_only_when_hidden`
- `club_trophies.club_trophies_state_check`
- `club_trophies.club_trophies_team_level_check`
- `club_trophies.club_trophies_team_name_check`
- `club_trophies.club_trophies_where_text_check`
- `club_trophies.club_trophies_won_on_near_year`
- `club_trophies.club_trophies_year_check`
- `club_trophy_offer_skips.club_trophy_offer_skips_ids_fit_source`
- `club_trophy_offer_skips.club_trophy_offer_skips_source_check`
- `club_trophy_reports.club_trophy_reports_added_has_a_finish`
- `club_trophy_reports.club_trophy_reports_answer_check`
- `club_trophy_reports.club_trophy_reports_answer_has_when`
- `club_trophy_reports.club_trophy_reports_answered_by_has_when`
- `club_trophy_reports.club_trophy_reports_cleared_is_empty`
- `club_trophy_reports.club_trophy_reports_closed_has_when`
- `club_trophy_reports.club_trophy_reports_closed_how_check`
- `club_trophy_reports.club_trophy_reports_club_reminded_by_has_when`
- `club_trophy_reports.club_trophy_reports_finish_text_check`
- `club_trophy_reports.club_trophy_reports_finish_text_only_for_other`
- `league_divisions.league_divisions_game_minutes_check`
- `news_posts.news_posts_staff_down_names_nobody`
- `organization_members.organization_members_runs_only_when_limited`
- `organization_members.organization_members_unscoped_roles_never_limited`
- `rep_development_goal_reviews.rep_development_goal_reviews_shown_check`
- `tournament_archives.tournament_archives_champions_is_array`

### CHECK only in PROD (0)
_none_

