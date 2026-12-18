'use client';

import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';
import { COACHES_HOME_PATH } from './coaches-portal-routes';
import { NO_COACH_ACCESS as NONE, coachAccessFromAnswer, type OrgCoachAccess } from './coach-access';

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

type Seed = { orgSlug: string; access: OrgCoachAccess };
const SeedContext = createContext<Seed | null>(null);

/**
 * ⚖ THE ADMIN SHELL'S ANSWER, READ ONCE ON THE SERVER (Lighter page loads 4a, 2026-12-18). The admin layout reads what the
 * assignments route answers for this person and club (`readAdminCoachAccess`, the route's own reader) and `AdminChrome` mounts
 * it here, so the rail, the phone bar, their billing alerts and the hub ask nothing (six identical fetches per hub open went).
 *
 * It lives in the layout's render, and dies with it: a sign-out unmounts this tree, so it can never replay one person's answer
 * to the next on a shared device — the reason the hook below never shared a fetch through a module cache (/review 2026-07-22).
 * Like the one fetch per mounted rail it replaces, it is the answer as of the page's load (a layout does not re-render on a
 * menu click). `unit: page-load-cost-4a.test.ts` keeps the admin side from fetching the route again.
 */
export function AdminCoachAccessSeed({ orgSlug, access, children }: { orgSlug: string; access: OrgCoachAccess; children: ReactNode }) {
  return createElement(SeedContext.Provider, { value: { orgSlug, access } }, children);
}

/**
 * Whether the signed-in user coaches — rep (in this org) and/or Basic (anywhere) — for the admin
 * shell's coach-view door. Returns BOTH signals so each caller routes correctly (see `coachDoorFor`
 * for the shared door rule; the rep-only tiles read `hasRepAccess` directly). `enabled` gates the
 * answer (pass `!isCanceled` to detect any coach; pass a rep-only condition where only rep matters).
 *
 * Inside the admin shell it reads the server's answer (`AdminCoachAccessSeed`) and fetches nothing. Anywhere else it fetches
 * per hook instance (aborted on unmount). NOT shared through a module-level cache: the admin logout path is a client
 * navigation, not a full reload, so a cache surviving the sign-out boundary could replay one user's result to the next on a
 * shared device (/review 2026-07-22).
 */
export function useCurrentOrgCoachAccess(
  orgSlug: string | null | undefined,
  enabled: boolean,
): OrgCoachAccess {
  const seed = useContext(SeedContext);
  const seeded = !!seed && !!orgSlug && seed.orgSlug === orgSlug;
  const [result, setResult] = useState<{ orgSlug: string | null; access: OrgCoachAccess }>({
    orgSlug: null,
    access: NONE,
  });

  useEffect(() => {
    if (!enabled || !orgSlug || seeded) return;

    const controller = new AbortController();
    fetch(`/api/coaches/${orgSlug}/assignments`, { cache: 'no-store', signal: controller.signal })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!controller.signal.aborted) setResult({ orgSlug, access: coachAccessFromAnswer(data) });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ orgSlug, access: NONE });
      });

    return () => controller.abort();
  }, [enabled, orgSlug, seeded]);

  if (!enabled || !orgSlug) return NONE;
  if (seeded) return seed.access;
  if (result.orgSlug !== orgSlug) return NONE;
  return result.access;
}
