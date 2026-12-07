# Dev vs Prod — structural drift

**Generated:** 2026-12-06 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 6 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 0 | 0 | — |
| Columns | 3 | 0 | 0 |
| Indexes | 0 | 0 | 0 |
| Constraints | 0 | 0 | — |
| RLS / CHECK | 3 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (0)
_none_

### Only in PROD (0)
_none_

## Columns
### Only in DEV (3)
- `club_event_refunds.fee_returned_at`
- `league_divisions.game_minutes`
- `organization_members.limited_to_levels`

### Only in PROD (0)
_none_

### Type/nullability/default changed (0)
_none_

## Indexes
### Only in DEV (0)
_none_

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (0)
_none_

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (3)
- `league_divisions.league_divisions_game_minutes_check`
- `organization_members.organization_members_runs_only_when_limited`
- `organization_members.organization_members_unscoped_roles_never_limited`

### CHECK only in PROD (0)
_none_

