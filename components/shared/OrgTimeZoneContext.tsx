'use client';

import { createContext, useContext } from 'react';
import { ORG_TIME_ZONE, isClubTimeZone } from '@/lib/timezone';

/**
 * The club's clock for client components (Club time zone plan, Stage 1). A client component has no club in scope, and
 * 266 of them format dates, so the zone reaches them here — mounted ONCE in `app/[orgSlug]/layout.tsx`, which wraps the
 * club's public pages, its tournament pages, the admin, the coaches portal and every volunteer screen — instead of a new
 * prop on each. The server layout and the client read the same value, so a server-rendered time and its hydration cannot
 * disagree after a zone is set.
 *
 * Outside that layout (the phone app's Today, a standalone coach page) the context is empty and reads as the default,
 * Eastern: those surfaces join in their own stage. No identity travels here, only a zone id, so it is safe in
 * service-worker-cached anonymous HTML.
 */
const OrgTimeZoneContext = createContext<string>(ORG_TIME_ZONE);

export function OrgTimeZoneProvider({ timeZone, children }: { timeZone: string | null | undefined; children: React.ReactNode }) {
  return (
    <OrgTimeZoneContext.Provider value={isClubTimeZone(timeZone) ? timeZone : ORG_TIME_ZONE}>
      {children}
    </OrgTimeZoneContext.Provider>
  );
}

/** The club's zone for the page being read; the default (Eastern) where no club layout wraps it. Pass it to the helpers in lib/timezone.ts. */
export function useOrgTimeZone(): string {
  return useContext(OrgTimeZoneContext);
}
