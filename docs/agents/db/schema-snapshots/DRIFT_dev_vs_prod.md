# Dev vs Prod — structural drift

**Generated:** 2026-12-17 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 40 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 2 | 0 | — |
| Columns | 17 | 0 | 0 |
| Indexes | 6 | 0 | 0 |
| Constraints | 6 | 0 | — |
| RLS / CHECK | 9 | 0 | 0 (RLS state) |
| Access rules | 0 | 0 | 0 |

## Tables
### Only in DEV (2)
- `club_opening_email_signups`
- `club_opening_email_stops`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (17)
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

### Only in PROD (0)
_none_

### Type/nullability/default changed (0)
_none_

## Indexes
### Only in DEV (6)
- `club_opening_email_signups_org_email`
- `club_opening_email_signups_pkey`
- `club_opening_email_signups_season_email`
- `club_opening_email_signups_unsent_clock`
- `club_opening_email_signups_year_email`
- `club_opening_email_stops_pkey`

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (6)
- `club_opening_email_signups.club_opening_email_signups_org_id_fkey`
- `club_opening_email_signups.club_opening_email_signups_pkey`
- `club_opening_email_signups.club_opening_email_signups_program_year_id_fkey`
- `club_opening_email_signups.club_opening_email_signups_season_id_fkey`
- `club_opening_email_stops.club_opening_email_stops_org_id_fkey`
- `club_opening_email_stops.club_opening_email_stops_pkey`

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (9)
- `club_opening_email_signups.club_opening_email_signups_email_check`
- `club_opening_email_signups.club_opening_email_signups_kind_check`
- `club_opening_email_signups.club_opening_email_signups_page_check`
- `club_opening_email_signups.club_opening_email_signups_sent_claimed`
- `club_opening_email_signups.club_opening_email_signups_target`
- `club_opening_email_signups.club_opening_email_signups_words_shown_check`
- `club_opening_email_signups.club_opening_email_signups_words_version_check`
- `club_opening_email_stops.club_opening_email_stops_email_check`
- `club_opening_email_stops.club_opening_email_stops_source_check`

### CHECK only in PROD (0)
_none_

## Access rules (each rule, by what it does)
### Only in DEV (0)
_none_

### Only in PROD (0)
_none_

### Rule changed (0)
_none_

