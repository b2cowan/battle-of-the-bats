-- 652_a_closed_accounts_unsubscribe_outlives_it.sql
--
-- Close my account, Stage 6 (the CASL NOTE of the Stage 4 /legal review; plan §16 "Stage 6 asks", 2026-12-15). A person who
-- unsubscribed from our promotional email holds that choice on their ACCOUNT (user_marketing_opt_outs, keyed by user_id),
-- which the day-14 wipe deletes with the account. So the wipe first copies it to the ADDRESS-level stop list
-- (email_address_stops, mig 547: "no more promotional email from FieldLogicHQ" for an address, read by every promotional
-- send), and the unsubscribe outlives the account. This widens the list's `source` to say where an entry came from.
--
-- ORDER, load-bearing: this goes to production BEFORE the Stage 6 code serves (the wipe writes source 'account_closed'; the
-- old check would refuse it and stop that person's wipe). Re-applying is harmless (the constraint is dropped and re-added).

ALTER TABLE public.email_address_stops DROP CONSTRAINT IF EXISTS email_address_stops_source_check;
ALTER TABLE public.email_address_stops
  ADD CONSTRAINT email_address_stops_source_check CHECK (source IN ('preview_link', 'account_closed'));

COMMENT ON TABLE public.email_address_stops IS
  'Track P (mig 547; /legal finding 3; owner 2026-11-26): "no more email from FieldLogicHQ" for an ADDRESS. Keyed to the address alone so it outlives what it came from and works from a forwarded copy. Read by every promotional send FieldLogicHQ makes (the preview email and sendMarketingEmail). Kept as the address only, for as long as we send any promotional email. source = where it came from: preview_link (the unsubscribe in the one preview email) or account_closed (mig 652: a closed account''s own unsubscribe, copied by the day-14 wipe before the account goes).';
