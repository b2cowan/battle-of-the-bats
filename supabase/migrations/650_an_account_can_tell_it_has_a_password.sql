-- Migration 650 — Close my account Stage 4: the close screens need to know whether an account has a password.
--
-- WHY: the in-app close screens (plan docs/projects/active/CLOSE_MY_ACCOUNT_PLAN.md §9.2) ask a person to prove who they
-- are before the account closes. Signing in is email and password only, but two small groups have no password yet (an
-- invited person who opened the link and left before the password step; a platform company user before their first reset
-- link, plan §9.2), and the screen sends them to set one first (ruled 2026-12-14). The sign-in service keeps that fact in auth.users.encrypted_password, which the
-- server's API cannot read directly (the same reason mig 474 reads auth.sessions through a function).
--
-- WHAT: one function that answers true only when the account exists and a password is set (the column is non-null and
-- not empty). False for an account with no password yet and for an account that does not exist. It returns a
-- yes/no and NEVER the stored hash. Callable only by the server's own key. Functions only; no table or column change.
--
-- Additive and re-runnable. Prod: apply BEFORE the code that calls it (the code treats a missing function as "has a
-- password", today's assumption, so the order is safe either way).

CREATE OR REPLACE FUNCTION public.account_has_password(p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = p_user_id
      AND encrypted_password IS NOT NULL
      AND encrypted_password <> ''
  );
$$;

REVOKE ALL ON FUNCTION public.account_has_password(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.account_has_password(uuid) TO service_role;

COMMENT ON FUNCTION public.account_has_password(uuid) IS
  'True only when the account exists and has a password set (auth.users.encrypted_password non-empty); false for an account with no password yet or no such account. Never returns the hash. Server key only. Used by the close-my-account screens (mig 650).';
