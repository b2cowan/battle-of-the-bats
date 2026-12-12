# Dev vs Prod — structural drift

**Generated:** 2026-12-12 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 213 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 7 | 0 | — |
| Columns | 93 | 0 | 0 |
| Indexes | 27 | 0 | 0 |
| Constraints | 45 | 0 | — |
| RLS / CHECK | 33 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (7)
- `club_event_team_notices`
- `club_helper_match_rejections`
- `club_helper_role_names`
- `club_helper_roles`
- `club_helpers`
- `club_people_settings`
- `club_trophy_line_dismissals`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (93)
- `club_event_payment_marks.team_entry_id`
- `club_event_payments.due_on`
- `club_event_payments.rep_team_id`
- `club_event_payments.team_billed_by_name`
- `club_event_payments.team_budget_category_id`
- `club_event_payments.team_budget_item_id`
- `club_event_payments.team_carried_by_program_year_id`
- `club_event_payments.team_name`
- `club_event_payments.team_program_year_id`
- `club_event_payments.team_sent_at`
- `club_event_payments.team_sent_by`
- `club_event_payments.team_sent_by_name`
- `club_event_payments.team_sent_method`
- `club_event_payments.team_sent_on`
- `club_event_payments.team_sent_reference`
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
- `club_events.teams_pay_by`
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
- `club_trophy_line_dismissals.dismissed_at`
- `club_trophy_line_dismissals.org_id`
- `club_trophy_line_dismissals.tournament_id`
- `rep_program_years.team_name`
- `tournament_archives.taken_off_by`
- `tournament_archives.taken_off_site_at`

### Only in PROD (0)
_none_

### Type/nullability/default changed (0)
_none_

## Indexes
### Only in DEV (27)
- `club_event_payments_team_budget_category_idx`
- `club_event_payments_team_budget_item_idx`
- `club_event_payments_team_carried_idx`
- `club_event_payments_team_idx`
- `club_event_payments_team_season_idx`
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
- `club_trophy_line_dismissals_org_idx`
- `club_trophy_line_dismissals_pkey`

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (45)
- `club_event_payment_marks.club_event_payment_marks_team_entry_id_fkey`
- `club_event_payments.club_event_payments_rep_team_id_fkey`
- `club_event_payments.club_event_payments_team_budget_category_id_fkey`
- `club_event_payments.club_event_payments_team_budget_item_id_fkey`
- `club_event_payments.club_event_payments_team_carried_by_program_year_id_fkey`
- `club_event_payments.club_event_payments_team_program_year_id_fkey`
- `club_event_payments.club_event_payments_team_sent_by_fkey`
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
- `club_trophy_line_dismissals.club_trophy_line_dismissals_org_id_fkey`
- `club_trophy_line_dismissals.club_trophy_line_dismissals_pkey`
- `club_trophy_line_dismissals.club_trophy_line_dismissals_tournament_id_fkey`
- `tournament_archives.tournament_archives_taken_off_by_fkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (33)
- `club_event_payments.club_event_payments_team_billed_by_name_check`
- `club_event_payments.club_event_payments_team_name_check`
- `club_event_payments.club_event_payments_team_season_shape`
- `club_event_payments.club_event_payments_team_sent_shape`
- `club_event_payments.club_event_payments_team_shape`
- `club_event_signup_people.club_event_signup_people_source_check`
- `club_event_signup_people.club_event_signup_people_source_shape`
- `club_event_signup_people.club_event_signup_people_taken_off`
- `club_event_signups.club_event_signups_kind_check`
- `club_event_signups.club_event_signups_saved_is_team`
- `club_event_signups.club_event_signups_team_shape`
- `club_event_signups.club_event_signups_team_states`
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
- `rep_program_years.rep_program_years_team_name_len`
- `tournament_archives.tournament_archives_taken_off_who_needs_when`

### CHECK only in PROD (0)
_none_

