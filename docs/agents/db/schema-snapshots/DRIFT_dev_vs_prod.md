# Dev vs Prod — structural drift

**Generated:** 2026-12-02 by `scripts/refresh-db-snapshots.mjs` (structure only — no business data).

**⚠️ 167 divergence(s)** across dev/prod.

| Dimension | Only in DEV | Only in PROD | Changed |
|---|---|---|---|
| Tables | 3 | 0 | — |
| Columns | 75 | 0 | 1 |
| Indexes | 21 | 0 | 0 |
| Constraints | 24 | 0 | — |
| RLS / CHECK | 36 | 0 | 0 (RLS state) |

## Tables
### Only in DEV (3)
- `club_event_credit_notes`
- `news_posts`
- `news_settings`

### Only in PROD (0)
_none_

## Columns
### Only in DEV (75)
- `club_event_credit_notes.amount_cents`
- `club_event_credit_notes.cancelled_at`
- `club_event_credit_notes.created_at`
- `club_event_credit_notes.emailed_at`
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
- `club_event_payments.received_again_at`
- `club_event_refunds.by_hand_at`
- `club_event_refunds.by_hand_method`
- `club_event_refunds.emailed_at`
- `club_event_refunds.fee_back_cents`
- `club_event_refunds.fee_entry_id`
- `club_event_refunds.marked_at`
- `club_event_refunds.marked_by`
- `club_event_refunds.marked_by_name`
- `club_event_refunds.rail`
- `club_event_refunds.slow_told_at`
- `club_event_refunds.started_by`
- `club_event_refunds.started_by_name`
- `club_event_refunds.tax_back_cents`
- `club_event_refunds.tax_entry_id`
- `club_event_refunds.tickets_entry_id`
- `club_event_refunds.voided_at`
- `club_event_refunds.whole`
- `club_event_signups.taken_off_by_name`
- `news_posts.created_at`
- `news_posts.created_by`
- `news_posts.details`
- `news_posts.edited_at`
- `news_posts.edited_by`
- `news_posts.first_seen_at`
- `news_posts.headline`
- `news_posts.id`
- `news_posts.kind`
- `news_posts.link_own_post_at`
- `news_posts.link_own_post_version`
- `news_posts.link_url`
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
- `photo_placements.position`
- `photo_placements.post_id`

### Only in PROD (0)
_none_

### Type/nullability/default changed (1)
- `club_event_refunds.online_payment_id` — dev: `uuid|uuid|YES|` | prod: `uuid|uuid|NO|`

## Indexes
### Only in DEV (21)
- `club_event_credit_notes_live_uniq`
- `club_event_credit_notes_org_id_number_key`
- `club_event_credit_notes_org_idx`
- `club_event_credit_notes_payment_id_seq_key`
- `club_event_credit_notes_pkey`
- `club_event_payments_org_ref_uniq`
- `club_event_refunds_club_uniq`
- `club_event_refunds_open_idx`
- `news_posts_created_by_idx`
- `news_posts_edited_by_idx`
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

### Only in PROD (0)
_none_

### Definition changed (0)
_none_

## Constraints (PK / UNIQUE / FK)
### Only in DEV (24)
- `club_event_credit_notes.club_event_credit_notes_org_id_fkey`
- `club_event_credit_notes.club_event_credit_notes_org_id_number_key`
- `club_event_credit_notes.club_event_credit_notes_payment_id_fkey`
- `club_event_credit_notes.club_event_credit_notes_payment_id_seq_key`
- `club_event_credit_notes.club_event_credit_notes_pkey`
- `club_event_credit_notes.club_event_credit_notes_refund_id_fkey`
- `club_event_refunds.club_event_refunds_fee_entry_id_fkey`
- `club_event_refunds.club_event_refunds_marked_by_fkey`
- `club_event_refunds.club_event_refunds_started_by_fkey`
- `club_event_refunds.club_event_refunds_tax_entry_id_fkey`
- `club_event_refunds.club_event_refunds_tickets_entry_id_fkey`
- `news_posts.news_posts_created_by_fkey`
- `news_posts.news_posts_edited_by_fkey`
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

### Only in PROD (0)
_none_

## RLS / CHECK
### RLS state differs (0)
_none_

### CHECK only in DEV (36)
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
- `club_event_refunds.club_event_refunds_by_hand_method_check`
- `club_event_refunds.club_event_refunds_fee_back_cents_check`
- `club_event_refunds.club_event_refunds_marked_by_name_check`
- `club_event_refunds.club_event_refunds_rail_check`
- `club_event_refunds.club_event_refunds_shape`
- `club_event_refunds.club_event_refunds_started_by_name_check`
- `club_event_refunds.club_event_refunds_tax_back_cents_check`
- `club_event_signups.club_event_signups_taken_off_by_name_check`
- `news_posts.news_posts_details_check`
- `news_posts.news_posts_down_has_why_and_when`
- `news_posts.news_posts_draft_is_a_club_post`
- `news_posts.news_posts_edited_has_when`
- `news_posts.news_posts_headline_check`
- `news_posts.news_posts_kind_check`
- `news_posts.news_posts_link_own_post_version_check`
- `news_posts.news_posts_link_url_check`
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

### CHECK only in PROD (0)
_none_

