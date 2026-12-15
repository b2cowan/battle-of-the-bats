-- 649 · The store app's alert addresses: one row per phone per signed-in person
--
-- One App, Android session 2 (docs/projects/active/ONE_APP_ANDROID_S2_BUILD_PROMPT.md; plan ONE_APP_PLAN.md §9 "Session 2 results").
-- Today only a browser can receive an alert (push_subscriptions, mig 101). The store app is a WebView with no browser alerts, so
-- its phone is addressed through Firebase Cloud Messaging: the app asks the phone for a registration token and Firebase's
-- installation id and the page sends both here, against the signed-in person.
--
--   native_push_devices   NEW. One row per phone per person. registration_token is UNIQUE: a phone that signs in as someone else
--                         MOVES its one row to the second person (the route upserts by token), it never stays on both.
--                         platform is 'android' today; 'ios' is reserved so Apple's route can share the table and the sender.
--                         installation_id is Firebase's installation id, kept so closing an account can ask Firebase to delete the
--                         installation (Firebase then clears it within 180 days). Same row security as push_subscriptions:
--                         RLS on with no policy, so only the server (service role) reads or writes; nothing is readable by
--                         another account, or by the person's own browser session.
--
-- Holds a person's alert address (a device identifier), no name, email or child's information. Delete rule matches the web table:
-- the row goes with the account (ON DELETE CASCADE) and, at "Close my account", explicitly (lib/account-close-plan.ts
-- ACCOUNT_ALERT_ADDRESS_TABLES, lib/account-alert-addresses.ts).

CREATE TABLE IF NOT EXISTS native_push_devices (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform           text        NOT NULL DEFAULT 'android' CHECK (platform IN ('android', 'ios')),
  registration_token text        NOT NULL UNIQUE,
  installation_id    text,
  device_label       text,
  app_version        text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  last_used_at       timestamptz
);

CREATE INDEX IF NOT EXISTS native_push_devices_user_idx ON native_push_devices(user_id);

ALTER TABLE native_push_devices ENABLE ROW LEVEL SECURITY;

GRANT ALL ON native_push_devices TO service_role;
