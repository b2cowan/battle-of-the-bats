import { redirect } from 'next/navigation';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-entitlements';
import { hasModuleEntitlement, isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { opensPeople } from '@/lib/club-people-access';
import { familiesBarredFor } from '@/lib/member-access';
import { notYoursScreenProps } from '@/lib/not-yours-server';
import PeopleFrame from '@/components/admin/kit/club/people/PeopleFrame';
import { NotYoursScreen } from '@/components/admin/kit/club/NotYoursScreen';

/**
 * PEOPLE — A CLUB PLACE (Board Ready Stage 3, rulings 2, 3 and 14). The gate is decided HERE, on the server, before any tab
 * mounts: `opensPeople`, the one pure answer the sidebar row, the bar and every route ask. Someone it is not open to sees the
 * ONE "not yours" screen; a member limited to some teams is told it is the whole club's. A tournament-only organization has
 * no club side; a team workspace goes to its portal; a plan that does not carry People (below League Plus) goes home.
 */
export default async function PeopleLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  // `allowSuspendedOrg` so a cancelled org reaches the redirect below rather than a 500 (every peer layout does the same).
  const ctx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  if (!ctx) redirect(`/auth/login?next=/${orgSlug}/admin/people`);
  if (ctx.org.slug !== orgSlug) redirect(`/${ctx.org.slug}/admin/people`);
  if (isTeamWorkspaceOrg(ctx.org)) redirect(`/${ctx.org.slug}/coaches`);
  if (isTournamentOnlyWorkspace(ctx.org)) redirect(`/${ctx.org.slug}/admin/tournaments`);
  if (!hasModuleEntitlement(ctx.org, 'module_people')) redirect(`/${ctx.org.slug}/admin`);
  if (!opensPeople({ role: ctx.role, capabilities: ctx.capabilities, limited: !!ctx.repGroupIds }, ctx.org)) {
    const limited = familiesBarredFor(ctx.role, !!ctx.repGroupIds);
    return <NotYoursScreen {...await notYoursScreenProps(ctx, limited ? 'peopleLimited' : 'people')} />;
  }
  return <PeopleFrame>{children}</PeopleFrame>;
}
