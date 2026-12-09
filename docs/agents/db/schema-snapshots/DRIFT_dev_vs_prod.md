# Dev vs Prod — structural drift

**Generated:** 2026-12-09 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 216 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 4 | 0 | — |
| Columns | 91 | 0 | 0 |
| Indexes | 36 | 0 | 0 |
| Constraints | 31 | 0 | — |
| RLS / CHECK | 52 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (4)
- `club_site_staff_requests`
- `club_trophies`
- `club_trophy_offer_skips`
- `club_trophy_reports`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (91)
- `club_event_refunds.fee_returned_at`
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
### Only in DEV (36)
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
### Only in DEV (31)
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

### CHECK only in DEV (52)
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

