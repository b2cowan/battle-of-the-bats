import { createClient } from './supabase-server';
import { getSignedInUser } from './two-step-session';
import { getAuthDestination } from './auth-destination';
import { isStoreHiddenPath } from './app-shell';

/**
 * Where an app launch of the front door (`/`) sends a person: signed in → their workspace (getAuthDestination's rules),
 * signed out → the public directory (browsing is free, no wall). Inside the store app a workspace destination that is
 * itself a plan page (a club with no web address yet is sent to start one) would bounce off the proxy back to `/` forever,
 * so the app goes to the directory instead (ONE_APP_PLAN.md §8.3).
 *
 * The ONE rule for both routes to it: app/page.tsx (a full page load: the installed web app's `/?source=pwa` launch, and
 * the store app's first load if it ever reaches the page) and app/api/app/front-door/route.ts (the store app's every
 * `/`, which proxy.ts rewrites there so an in-app tap never draws the front door's empty frame on the way through).
 */
export async function appFrontDoorDestination({ inStoreApp }: { inStoreApp: boolean }): Promise<string> {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user?.email) return '/discover';
  const destination = await getAuthDestination();
  return inStoreApp && isStoreHiddenPath(destination.split(/[?#]/)[0]) ? '/discover' : destination;
}
