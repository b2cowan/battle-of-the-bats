import { redirect } from 'next/navigation';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-entitlements';
import { hasModuleEntitlement, isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { opensPeople } from '@/lib/club-people-access';
import { notYoursScreenProps } from '@/lib/not-yours-server';
import PeopleFrame from '@/components/admin/kit/club/people/PeopleFrame';
import { NotYoursScreen } from '@/components/admin/kit/club/NotYoursScreen';

/**
 * PEOPLE — A CLUB PLACE (Board Ready Stage 3, rulings 2, 3 and 14). The gate is decided HERE, on the server, before any tab
 * mounts: `opensPeople`, the one pure answer the sidebar row, the bar and every route ask. Someone it is not open to sees the
 * ONE "not yours" screen. A member limited to some levels who holds People opens it and reads their levels' coaches only (Club seats Stage 3). A tournament-only organization has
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
    // ⚖ One plain refusal for everyone (Club seats Stage 3, ruling 2, owner 2026-12-21): a member limited to some levels who holds
    // People now opens it (their levels' coaches only), so the old "it is the whole club's" screen would say something untrue.
    return <NotYoursScreen {...await notYoursScreenProps(ctx, 'people')} />;
  }
  return <PeopleFrame>{children}</PeopleFrame>;
}
