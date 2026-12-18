'use client';

import { createContext, createElement, useContext, type ReactNode } from 'react';
import { COACHES_HOME_PATH } from './coaches-portal-routes';
import { NO_COACH_ACCESS as NONE, type OrgCoachAccess } from './coach-access';

export type { OrgCoachAccess } from './coach-access';

/**
 * The admin shell's coach-view door for a given access result: whether to show it and where it
 * points (rep coach → this org's portal; Basic-only coach → the global launchpad). Single source
 * of truth so the desktop sidebar + mobile nav can't drift on the rule.
 */
export function coachDoorFor(access: OrgCoachAccess, orgSlug: string | null | undefined, standaloneOwner = false) {
  return {
    show: standaloneOwner || access.hasRepAccess || access.hasBasicCoachTeam,
    href: (standaloneOwner || access.hasRepAccess) && orgSlug ? `/${orgSlug}/coaches` : COACHES_HOME_PATH,
  };
}

const SeedContext = createContext<OrgCoachAccess>(NONE);

/**
 * ⚖ THE ADMIN SHELL'S ANSWER, READ ONCE ON THE SERVER (Lighter page loads 4a, 2026-12-18). The admin layout reads what the
 * assignments route answers for this person and club (`readCoachAssignmentsFor`, the route's own reader) and `AdminChrome`
 * mounts it here, so the rail, the phone bar, their billing alerts and the hub ask nothing (six identical fetches per hub open
 * went).
 *
 * It lives in the layout's render, and dies with it: a sign-out unmounts this tree, so it can never replay one person's answer
 * to the next on a shared device — the reason the hook below never shared a fetch through a module cache (/review 2026-07-22).
 * Like the one fetch per mounted rail it replaces, it is the answer as of the page's load (a layout does not re-render on a
 * menu click). `unit: page-load-cost-4a.test.ts` keeps the admin side from fetching the route again.
 */
export function AdminCoachAccessSeed({ access, children }: { access: OrgCoachAccess; children: ReactNode }) {
  return createElement(SeedContext.Provider, { value: access }, children);
}

/**
 * Whether the signed-in user coaches — rep (in this org) and/or Basic (anywhere) — for the admin
 * shell's coach-view door. Returns BOTH signals so each caller routes correctly (see `coachDoorFor`
 * for the shared door rule; the rep-only tiles read `hasRepAccess` directly). `enabled` gates the
 * answer (pass `!isCanceled` to detect any coach; pass a rep-only condition where only rep matters).
 *
 * Every caller sits inside the admin shell, so it reads the server's answer (`AdminCoachAccessSeed`) and fetches nothing;
 * outside the shell there is no answer, and it is "not a coach".
 */
export function useCurrentOrgCoachAccess(
  orgSlug: string | null | undefined,
  enabled: boolean,
): OrgCoachAccess {
  const access = useContext(SeedContext);
  return enabled && orgSlug ? access : NONE;
}
