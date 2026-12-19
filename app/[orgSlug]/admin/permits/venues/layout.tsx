import { redirectWorkspaceWithoutProgram } from '@/lib/coach-portal-request';

/**
 * Permits & venues › Venues' door (Club seats Stage 1, asks 1 and 14, owner 2026-12-18): Organization's old Venue library,
 * moved beside the permits. The place's own layout (`../layout.tsx`) asks everything the library's door asked before:
 * signed in, never a Tournament plan, never a suspended club, and `canReadVenueLibrary` (Board Ready trust close-out 2,
 * owner 2026-11-18) — anyone else is sent home, never shown a page whose read is refused. The plan stays with the page.
 * The one question it does not ask stays here: a Premium workspace's plan has no library and the page had no door for it,
 * so it goes home to its Coaches Portal (Retire the old tournament-only menu, step 3 — `lib/typed-only-pages.ts`).
 */
export default async function VenuesLayout({
  params,
  children,
}: {
  params: Promise<{ orgSlug: string }>;
  children: React.ReactNode;
}) {
  const { orgSlug } = await params;
  await redirectWorkspaceWithoutProgram(orgSlug, 'venues');
  return children;
}
