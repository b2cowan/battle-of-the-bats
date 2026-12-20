# Dev vs Prod — structural drift

**Generated:** 2026-12-20 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 242 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 7 | 0 | — |
| Columns | 105 | 0 | 0 |
| Indexes | 37 | 0 | 0 |
| Constraints | 36 | 0 | — |
| RLS / CHECK | 50 | 0 | 0 (RLS state) |
| Access rules | 2 | 0 | 0 |

## Tables
### Only in DEV (7)
- `club_camp_child_sessions`
- `club_camp_children`
- `club_camp_signups`
- `club_event_sessions`
- `club_opening_email_signups`
- `club_opening_email_stops`
- `follower_alerts`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (105)
- `club_camp_child_sessions.child_id`
- `club_camp_child_sessions.created_at`
- `club_camp_child_sessions.decided_at`
- `club_camp_child_sessions.decided_by`
- `club_camp_child_sessions.early_bird`
- `club_camp_child_sessions.ended_at`
- `club_camp_child_sessions.ended_by`
- `club_camp_child_sessions.event_id`
- `club_camp_child_sessions.id`
- `club_camp_child_sessions.lapse_emailed_at`
- `club_camp_child_sessions.offer_emailed_at`
- `club_camp_child_sessions.offer_until`
- `club_camp_child_sessions.offered_at`
- `club_camp_child_sessions.org_id`
- `club_camp_child_sessions.price_cents`
- `club_camp_child_sessions.session_id`
- `club_camp_child_sessions.signed_up_on`
- `club_camp_child_sessions.signup_id`
- `club_camp_child_sessions.state`
- `club_camp_child_sessions.updated_at`
- `club_camp_child_sessions.waitlist_position`
- `club_camp_child_sessions.waitlist_since`
- `club_camp_children.added_by_club`
- `club_camp_children.answers_cleared_at`
- `club_camp_children.birth_year`
- `club_camp_children.created_at`
- `club_camp_children.event_id`
- `club_camp_children.first_name`
- `club_camp_children.id`
- `club_camp_children.last_name`
- `club_camp_children.org_id`
- `club_camp_children.position`
- `club_camp_children.signup_id`
- `club_camp_children.updated_at`
- `club_camp_signups.added_by_club`
- `club_camp_signups.added_by_user_id`
- `club_camp_signups.contact_email`
- `club_camp_signups.contact_name`
- `club_camp_signups.created_at`
- `club_camp_signups.event_id`
- `club_camp_signups.guardian_at`
- `club_camp_signups.guardian_phone`
- `club_camp_signups.guardian_version`
- `club_camp_signups.guardian_words`
- `club_camp_signups.id`
- `club_camp_signups.link_version`
- `club_camp_signups.org_id`
- `club_camp_signups.ref`
- `club_camp_signups.submission_id`
- `club_camp_signups.updated_at`
- `club_event_sessions.cancelled_at`
- `club_event_sessions.created_at`
- `club_event_sessions.day_mode`
- `club_event_sessions.days`
- `club_event_sessions.early_price_cents`
- `club_event_sessions.end_time`
- `club_event_sessions.event_id`
- `club_event_sessions.id`
- `club_event_sessions.name`
- `club_event_sessions.org_id`
- `club_event_sessions.price_cents`
- `club_event_sessions.spots`
- `club_event_sessions.start_time`
- `club_event_sessions.updated_at`
- `club_events.born_from_year`
- `club_events.born_to_year`
- `club_events.camp_auto_accept`
- `club_events.camp_offer_days`
- `club_events.deposit_cents`
- `club_events.early_bird_until`
- `club_events.overnight`
- `club_events.rest_due_on`
- `club_opening_email_signups.claimed_at`
- `club_opening_email_signups.created_at`
- `club_opening_email_signups.email`
- `club_opening_email_signups.id`
- `club_opening_email_signups.kind`
- `club_opening_email_signups.last_date_shown`
- `club_opening_email_signups.org_id`
- `club_opening_email_signups.page`
- `club_opening_email_signups.program_year_id`
- `club_opening_email_signups.season_id`
- `club_opening_email_signups.sent_at`
- `club_opening_email_signups.words_shown`
- `club_opening_email_signups.words_version`
- `club_opening_email_stops.email`
- `club_opening_email_stops.org_id`
- `club_opening_email_stops.source`
- `club_opening_email_stops.stopped_at`
- `follower_alerts.announcement_id`
- `follower_alerts.body`
- `follower_alerts.created_at`
- `follower_alerts.game_id`
- `follower_alerts.group_key`
- `follower_alerts.id`
- `follower_alerts.kind`
- `follower_alerts.link`
- `follower_alerts.org_id`
- `follower_alerts.read_at`
- `follower_alerts.title`
- `follower_alerts.tournament_id`
- `follower_alerts.user_id`
- `league_seasons.poster_choices`
- `organization_members.limited_to_tournaments`
- `photo_answers.camp_child_id`

### Only in PROD (0)
_none_

### Type/nullability/default changed (0)
_none_

## Indexes
### Only in DEV (37)
- `club_camp_child_sessions_decided_by_idx`
- `club_camp_child_sessions_event_idx`
- `club_camp_child_sessions_offer_idx`
- `club_camp_child_sessions_once`
- `club_camp_child_sessions_org_idx`
- `club_camp_child_sessions_pkey`
- `club_camp_child_sessions_session_idx`
- `club_camp_child_sessions_signup_idx`
- `club_camp_children_event_idx`
- `club_camp_children_org_idx`
- `club_camp_children_pkey`
- `club_camp_children_position_uniq`
- `club_camp_signups_added_by_idx`
- `club_camp_signups_event_idx`
- `club_camp_signups_org_idx`
- `club_camp_signups_pkey`
- `club_camp_signups_ref_uniq`
- `club_camp_signups_submission_idx`
- `club_event_sessions_event_idx`
- `club_event_sessions_org_idx`
- `club_event_sessions_pkey`
- `club_opening_email_signups_org_email`
- `club_opening_email_signups_pkey`
- `club_opening_email_signups_season_email`
- `club_opening_email_signups_unsent_clock`
- `club_opening_email_signups_year_email`
- `club_opening_email_stops_pkey`
- `follower_alerts_announcement`
- `follower_alerts_created`
- `follower_alerts_game`
- `follower_alerts_org`
- `follower_alerts_pkey`
- `follower_alerts_tournament`
- `follower_alerts_user_created`
- `follower_alerts_user_group`
- `follower_alerts_user_unread`
- `photo_answers_camp_child_idx`

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (36)
- `club_camp_child_sessions.club_camp_child_sessions_child_id_fkey`
- `club_camp_child_sessions.club_camp_child_sessions_decided_by_fkey`
- `club_camp_child_sessions.club_camp_child_sessions_event_id_fkey`
- `club_camp_child_sessions.club_camp_child_sessions_once`
- `club_camp_child_sessions.club_camp_child_sessions_org_id_fkey`
- `club_camp_child_sessions.club_camp_child_sessions_pkey`
- `club_camp_child_sessions.club_camp_child_sessions_session_id_fkey`
- `club_camp_child_sessions.club_camp_child_sessions_signup_id_fkey`
- `club_camp_children.club_camp_children_event_id_fkey`
- `club_camp_children.club_camp_children_org_id_fkey`
- `club_camp_children.club_camp_children_pkey`
- `club_camp_children.club_camp_children_position_uniq`
- `club_camp_children.club_camp_children_signup_id_fkey`
- `club_camp_signups.club_camp_signups_added_by_user_id_fkey`
- `club_camp_signups.club_camp_signups_event_id_fkey`
- `club_camp_signups.club_camp_signups_org_id_fkey`
- `club_camp_signups.club_camp_signups_pkey`
- `club_camp_signups.club_camp_signups_ref_uniq`
- `club_camp_signups.club_camp_signups_submission_id_fkey`
- `club_event_sessions.club_event_sessions_event_id_fkey`
- `club_event_sessions.club_event_sessions_org_id_fkey`
- `club_event_sessions.club_event_sessions_pkey`
- `club_opening_email_signups.club_opening_email_signups_org_id_fkey`
- `club_opening_email_signups.club_opening_email_signups_pkey`
- `club_opening_email_signups.club_opening_email_signups_program_year_id_fkey`
- `club_opening_email_signups.club_opening_email_signups_season_id_fkey`
- `club_opening_email_stops.club_opening_email_stops_org_id_fkey`
- `club_opening_email_stops.club_opening_email_stops_pkey`
- `follower_alerts.follower_alerts_announcement_id_fkey`
- `follower_alerts.follower_alerts_game_id_fkey`
- `follower_alerts.follower_alerts_org_id_fkey`
- `follower_alerts.follower_alerts_pkey`
- `follower_alerts.follower_alerts_tournament_id_fkey`
- `follower_alerts.follower_alerts_user_group`
- `follower_alerts.follower_alerts_user_id_fkey`
- `photo_answers.photo_answers_camp_child_id_fkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (50)
- `club_camp_child_sessions.club_camp_child_sessions_ended`
- `club_camp_child_sessions.club_camp_child_sessions_ended_by_check`
- `club_camp_child_sessions.club_camp_child_sessions_offer`
- `club_camp_child_sessions.club_camp_child_sessions_price_cents_check`
- `club_camp_child_sessions.club_camp_child_sessions_state_check`
- `club_camp_child_sessions.club_camp_child_sessions_waitlist`
- `club_camp_child_sessions.club_camp_child_sessions_waitlist_position_check`
- `club_camp_children.club_camp_children_birth_year_check`
- `club_camp_children.club_camp_children_first_name_check`
- `club_camp_children.club_camp_children_last_name_check`
- `club_camp_children.club_camp_children_position_check`
- `club_camp_signups.club_camp_signups_contact_email_check`
- `club_camp_signups.club_camp_signups_contact_name_check`
- `club_camp_signups.club_camp_signups_guardian_line`
- `club_camp_signups.club_camp_signups_guardian_phone_check`
- `club_camp_signups.club_camp_signups_guardian_version_check`
- `club_camp_signups.club_camp_signups_guardian_words_check`
- `club_camp_signups.club_camp_signups_phone_online`
- `club_camp_signups.club_camp_signups_ref_check`
- `club_event_sessions.club_event_sessions_day_mode_check`
- `club_event_sessions.club_event_sessions_days_check`
- `club_event_sessions.club_event_sessions_early_below`
- `club_event_sessions.club_event_sessions_early_price_cents_check`
- `club_event_sessions.club_event_sessions_name_check`
- `club_event_sessions.club_event_sessions_price_cents_check`
- `club_event_sessions.club_event_sessions_spots_check`
- `club_event_sessions.club_event_sessions_time`
- `club_events.club_events_born_years`
- `club_events.club_events_camp_family_only`
- `club_events.club_events_camp_offer_days_range`
- `club_events.club_events_deposit_range`
- `club_events.club_events_rest_due_with_deposit`
- `club_opening_email_signups.club_opening_email_signups_email_check`
- `club_opening_email_signups.club_opening_email_signups_kind_check`
- `club_opening_email_signups.club_opening_email_signups_page_check`
- `club_opening_email_signups.club_opening_email_signups_sent_claimed`
- `club_opening_email_signups.club_opening_email_signups_target`
- `club_opening_email_signups.club_opening_email_signups_words_shown_check`
- `club_opening_email_signups.club_opening_email_signups_words_version_check`
- `club_opening_email_stops.club_opening_email_stops_email_check`
- `club_opening_email_stops.club_opening_email_stops_source_check`
- `follower_alerts.follower_alerts_announcement_names_it`
- `follower_alerts.follower_alerts_body_check`
- `follower_alerts.follower_alerts_group_key_check`
- `follower_alerts.follower_alerts_kind_check`
- `follower_alerts.follower_alerts_link_check`
- `follower_alerts.follower_alerts_score_names_game`
- `follower_alerts.follower_alerts_title_check`
- `league_seasons.league_seasons_poster_choices_valid`
- `organization_members.organization_members_owner_never_tournament_limited`

### CHECK only in PROD (0)
_none_

## Access rules (each rule, by what it does)
### Only in DEV (2)
- `follower_alerts.own follower alerts select`
- `follower_alerts.two_step_passed`

### Only in PROD (0)
_none_

### Rule changed (0)
_none_

