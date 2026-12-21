'use client';

/**
 * useHelpDoor — how a door into a workspace's guide opens (One app C1-C; P5 and ask 6 of 2026-12-19; the rule and its
 * reasons live in lib/help-door.ts, `helpDoorFor`).
 *
 *   - On a phone (900px and under, the width every phone bar uses) and in the store app: the SAME window, carrying
 *     `?back=<this page>` so the guide's arrow returns here. The door closes whatever sheet or drawer it sits in during the
 *     tap (`sameWindow` tells the caller), so a sheet's Back step lets the navigation push over its entry.
 *   - On a computer: a new tab, exactly as the 2026-08-14 ruling left it.
 *
 * Returns the rule for this page, to apply to each door's address. The server paints the phone form (`useIsPhoneNav`
 * answers true there); a computer moves to the new tab as it wakes.
 */
import { usePublicPathname } from '@/lib/use-public-pathname';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import { useInStoreApp } from '@/lib/hooks/useInStoreApp';
import { helpDoorFor, type HelpDoor } from '@/lib/help-door';

export function useHelpDoor(): (href: string) => HelpDoor {
  const pathname = usePublicPathname();
  const phone = useIsPhoneNav();
  const inApp = useInStoreApp();
  const sameWindow = phone || inApp;
  return (href: string) => helpDoorFor(href, pathname, sameWindow);
}
