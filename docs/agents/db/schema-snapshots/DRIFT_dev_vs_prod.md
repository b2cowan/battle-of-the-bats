# Dev vs Prod — structural drift

**Generated:** 2026-12-19 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 120 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 4 | 0 | — |
| Columns | 51 | 0 | 0 |
| Indexes | 18 | 0 | 0 |
| Constraints | 16 | 0 | — |
| RLS / CHECK | 29 | 0 | 0 (RLS state) |
| Access rules | 2 | 0 | 0 |

## Tables
### Only in DEV (4)
- `club_event_sessions`
- `club_opening_email_signups`
- `club_opening_email_stops`
- `follower_alerts`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (51)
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

### Only in PROD (0)
_none_

### Type/nullability/default changed (0)
_none_

## Indexes
### Only in DEV (18)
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

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (16)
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

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (29)
- `club_event_sessions.club_event_sessions_day_mode_check`
- `club_event_sessions.club_event_sessions_days_check`
- `club_event_sessions.club_event_sessions_early_below`
- `club_event_sessions.club_event_sessions_early_price_cents_check`
- `club_event_sessions.club_event_sessions_name_check`
- `club_event_sessions.club_event_sessions_price_cents_check`
- `club_event_sessions.club_event_sessions_spots_check`
- `club_event_sessions.club_event_sessions_time`
- `club_events.club_events_born_years`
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

