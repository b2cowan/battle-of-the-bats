import { redirect } from 'next/navigation';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { opensTournamentSponsorListNow } from '@/lib/tournament-sponsor-list-server';

/**
 * A TOURNAMENT-ONLY ORGANIZATION'S SPONSORS PAGE (Public tournament pages Part 3, §7a ruling 2; the drawing's tab 7). Decided
 * HERE, on the server, before the page mounts: `opensTournamentSponsorListNow`, the answer the sidebar's row (the admin
 * layout's read) and every sponsor-list route ask. Absent on the free plan, and for anyone it is not open to: a visit lands on
 * the Tournaments list (no row points here for them). A club keeps its sponsors in Sponsorships, whose own layout decides.
 */
export default async function TournamentSponsorsLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  // `allowSuspendedOrg` so a cancelled org reaches the redirect below rather than a 500 (every peer layout does the same).
  const ctx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  if (!ctx) redirect(`/auth/login?next=/${orgSlug}/admin/tournaments/sponsors`);
  const base = `/${ctx.org.slug}/admin`;
  if (ctx.org.slug !== orgSlug) redirect(`${base}/tournaments/sponsors`);
  if (!isTournamentOnlyWorkspace(ctx.org)) redirect(`${base}/sponsorships/sponsors`);
  // A cancelled organization is refused by the rule too (its tournaments area is suspended).
  // A failed read of their tournament ticks is a refusal, never a pass.
  if (!(await opensTournamentSponsorListNow(ctx).catch(() => false))) redirect(`${base}/tournaments/manage`);
  return <>{children}</>;
}
