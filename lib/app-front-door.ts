import { createClient } from './supabase-server';
import { getSignedInUser } from './two-step-session';
import { getAuthDestination } from './auth-destination';
import { isStoreHiddenPath } from './app-shell';
import { APP_TODAY_PATH } from './login-destination';

/**
 * Where an app launch of the front door (`/`) sends a person: signed in → Today (since One app R1; their workspace by
 * getAuthDestination's rules before), signed out → the public directory (browsing is free, no wall). Inside the store
 * app a destination that is itself a plan page would bounce off the proxy back to `/` forever, so the app goes to the
 * directory instead (ONE_APP_PLAN.md §8.3) — kept as the last line, whatever the line above it decides.
 *
 * The ONE rule for both routes to it: app/page.tsx (a full page load: the installed web app's `/?source=pwa` launch, and
 * the store app's first load if it ever reaches the page) and app/api/app/front-door/route.ts (the store app's every
 * `/`, which proxy.ts rewrites there so an in-app tap never draws the front door's empty frame on the way through).
 */
export async function appFrontDoorDestination({ inStoreApp }: { inStoreApp: boolean }): Promise<string> {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user?.email) return '/discover';
  // ⚖ THE APP OPENS ON TODAY for everyone signed in (One app R1, ruling 2, owner 2026-12-16), a person with one team
  // included: both callers are app launches (the store app's every `/`, the installed web app's `/?source=pwa`), and a
  // browser never reaches here, so it keeps landing where getAuthDestination sends it. The one exception is a recovery
  // page (a suspended member is shown why), which still wins. getAuthDestination also reconciles a waiting invitee's
  // invitations onto this identity, which Today then lists.
  const resolved = await getAuthDestination();
  const destination = resolved.startsWith('/auth/') ? resolved : APP_TODAY_PATH;
  return inStoreApp && isStoreHiddenPath(destination.split(/[?#]/)[0]) ? '/discover' : destination;
}
