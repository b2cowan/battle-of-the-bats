import { androidAppLinksForHost } from '@/lib/android-app-links';

/** The Android app link file. What it lists depends on the address asked: see `lib/android-app-links.ts`. */
export function GET(request: Request) {
  return Response.json(androidAppLinksForHost(request.headers.get('host')), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
