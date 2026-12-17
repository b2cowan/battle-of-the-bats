import { cache } from 'react';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { assertSafeSupabaseServerEnvironment } from './supabase-safety';
import { isSupabaseAuthCookieName } from './supabase-auth-cookie';
import { getSessionTwoStep } from './api-auth';

export async function createClient() {
  assertSafeSupabaseServerEnvironment('Supabase server client');

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — middleware handles session refresh
          }
        },
      },
    }
  );
}

/**
 * Request-memoized auth lookup — the sibling of getUserAccessContextsCached (lib/user-contexts).
 * `supabase.auth.getUser()` revalidates the JWT against the Supabase Auth server (a real network
 * round trip, not a cookie decode), and a nested layout tree calls it at every level: before this
 * existed, one /account/* request paid it three times (consumer layout + account layout + page).
 * React cache() collapses those to one call per request. Use this wherever a server component
 * only needs to know WHO the user is; keep calling createClient() directly when you need the
 * client itself (auth flows, RLS-scoped queries).
 *
 * ONE sign-in check per server pass (Lighter page loads Stage 2): this reads through `getSessionTwoStep`
 * (lib/api-auth.ts), the same request cache `getAuthContext` reads, so a page whose layout asks both
 * (the admin layout does) checks the session once, not twice. Same answer as before: null too when
 * two-step is on and this session has not typed the code (lib/two-step-session.ts). Only server
 * components call this, where a refreshed session's cookies cannot be written anyway (the proxy
 * refreshes them).
 */
export const getAuthUserCached = cache(async () => {
  const state = await getSessionTwoStep();
  return state?.passed ? state.user : null;
});

/**
 * Cheap "might this request be signed in" — cookie-NAME presence only. @supabase/ssr names
 * its session cookies `sb-<project-ref>-auth-token` (chunked as `.0`, `.1`, … when large);
 * the match itself lives in `lib/supabase-auth-cookie.ts` (two hand-written copies of the
 * pattern is how one of them ends up clearing three out of four) — never inline the string
 * match at a call site. For anonymous fast-paths that want to skip session
 * resolution entirely on high-traffic public renders (e.g. the tournament layout's
 * acquisition banner). NEVER an auth decision — a stale cookie passes this check; anything
 * gating real access must still resolve the session.
 */
export async function hasSupabaseSessionCookie(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.getAll().some(c => isSupabaseAuthCookieName(c.name));
}
