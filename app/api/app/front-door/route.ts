import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveSameHostOrigin } from '@/lib/app-origin';
import { appFrontDoorDestination } from '@/lib/app-front-door';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The store app's front door (One app, found on the Pixel 9 2026-12-13). proxy.ts rewrites every `/` the app asks for to
 * here, so the app is forwarded before anything is drawn: signed in → the workspace, signed out → the directory
 * (lib/app-front-door.ts, the same rule app/page.tsx keeps for a full page load).
 *
 * Why not the page's own redirect: a link tapped inside the app (the "Built on FieldLogicHQ" credit, a logo) is an
 * in-page navigation, and a redirect thrown by a PAGE arrives after the router has already drawn that page's frame —
 * the header, an empty middle and the public footer showed for about a second before the workspace. A redirect answer
 * here is followed by the request itself, so the router only ever draws where the person lands.
 *
 * Not an access decision (anyone can send the app's marker): it only chooses where `/` leads, and every page it leads to
 * authorizes as usual. `private, no-store` keeps a person's destination out of every shared cache.
 */
export const GET = withObservability(async (req: Request) => {
  const destination = await appFrontDoorDestination({ inStoreApp: true });
  const res = NextResponse.redirect(new URL(destination, resolveSameHostOrigin(req)), { status: 307 });
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('Vary', 'User-Agent');
  return res;
}, { route: '/api/app/front-door' });
