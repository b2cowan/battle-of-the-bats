# Dev vs Prod — structural drift

**Generated:** 2027-01-01 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 9 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 0 | 0 | — |
| Columns | 0 | 0 | 0 |
| Indexes | 0 | 0 | 0 |
| Constraints | 0 | 0 | — |
| RLS / CHECK | 0 | 0 | 0 (RLS state) |
| Access rules | 1 | 8 | 0 |

## Tables
### Only in DEV (0)
_none_

### Only in PROD (0)
_none_

## Columns
### Only in DEV (0)
_none_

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

### CHECK only in DEV (0)
_none_

### CHECK only in PROD (0)
_none_

## Access rules (each rule, by what it does)
### Only in DEV (1)
- `games.games_member_read`

### Only in PROD (8)
- `announcements.announcements_anon_read`
- `diamonds.diamonds_anon_read`
- `divisions.age_groups_anon_read`
- `games.games_anon_read`
- `pools.pools_anon_read`
- `tournament_archives.anon_read_archives`
- `tournament_archives.archives_anon_read`
- `tournaments.tournaments_anon_read`

### Rule changed (0)
_none_

