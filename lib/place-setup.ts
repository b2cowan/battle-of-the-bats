/**
 * lib/place-setup.ts — WHO SEES PEOPLE › SETUP AND PERMITS & VENUES › SETUP (Club seats Stage 2C; owner rulings 2026-12-19,
 * asks 3 and 9). Client-safe, pure. The tab row (`clubPlaceAt`), the Setup pages' own server gate and the brief provider's permit read
 * all ask here, so the tab is never shown where the page would send the reader away.
 *
 * ⚖ "As today" (ask 3, the drawing's "Who reads, who changes"): each setting stays with the seats its card had on Settings —
 *   People and documents: the owner and admins, where the club has People (the People gate itself is the place's layout).
 *   Booking on the club's time: the owner and admins, on a plan with the Venue library, once the club
 *   holds a permit (ruling 9: "shown only once the club holds a permit", today's card rule).
 */
import { hasOrgVenueLibrary } from './plan-features';
import type { OrgPlan } from './types';

/** People › Setup: the owner's and an admin's (the People settings route's write). */
export const peopleSetupShows = (role: string | null | undefined): boolean => role === 'owner' || role === 'admin';

/** Permits & venues › Setup, before the permit is known: may this seat ever have it? (The brief provider then asks for a permit, never the brief.) */
export const permitsSetupMayShow = (p: { role: string | null | undefined; planId: OrgPlan | null | undefined }): boolean =>
  // ⚖ Club seats Stage 3, ruling 13: owner and admin only — the club-time switch is a club setting, so the Fields and permits
  // holder (a schedule builder) is not given its Setup tab.
  (p.role === 'owner' || p.role === 'admin') && hasOrgVenueLibrary(p.planId);
