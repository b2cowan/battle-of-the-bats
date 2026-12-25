-- 680_five_tables_are_indexed_by_their_club.sql
--
-- Five tables carry org_id with no index leading on it (scripts/check-index-coverage.mjs). Reads by club, and the
-- cascade or SET NULL when a club is deleted, scan the whole table. One plain index each. No data is written and no
-- column, rule or function changes; re-runnable. (owner yes 2026-12-25)

CREATE INDEX IF NOT EXISTS club_form_storage_removals_org_id_idx ON public.club_form_storage_removals (org_id);
CREATE INDEX IF NOT EXISTS early_access_lead_dismissed_offers_org_id_idx ON public.early_access_lead_dismissed_offers (org_id);
CREATE INDEX IF NOT EXISTS online_payment_clear_decisions_org_id_idx ON public.online_payment_clear_decisions (org_id);
CREATE INDEX IF NOT EXISTS platform_account_emails_org_id_idx ON public.platform_account_emails (org_id);
CREATE INDEX IF NOT EXISTS platform_charge_tax_looks_org_id_idx ON public.platform_charge_tax_looks (org_id);
