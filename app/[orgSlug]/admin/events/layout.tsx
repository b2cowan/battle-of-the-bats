import { redirect } from 'next/navigation';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-entitlements';
import { hasModuleEntitlement, isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { opensEvents } from '@/lib/club-events-place';
import { notYoursScreenProps } from '@/lib/not-yours-server';
import EventsFrame from '@/components/admin/kit/club/events/EventsFrame';
import { NotYoursScreen } from '@/components/admin/kit/club/NotYoursScreen';

/**
 * EVENTS — A CLUB PLACE IN PROGRAMS (Board Ready Stage 5, Part 1; round 1 ask 1, Part 1 asks 11 and 12). The gate is decided
 * HERE, on the server, before any page mounts: `opensEvents`, the one pure answer the sidebar row, the bar and every route ask.
 * Someone it is not open to sees the ONE "not yours" screen, with the owner named (the owner gives the access in Manage
 * member). A tournament-only organization has no club side; a team workspace goes to its portal; a plan that does not carry
 * Events (or a cancelled one, or production while Events is held: lib/events-open.ts) goes home — that is not "not yours".
 */
export default async function EventsLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  // `allowSuspendedOrg` so a cancelled org reaches the redirect below rather than a 500 (every peer layout does the same).
  const ctx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  if (!ctx) redirect(`/auth/login?next=/${orgSlug}/admin/events`);
  if (ctx.org.slug !== orgSlug) redirect(`/${ctx.org.slug}/admin/events`);
  if (isTeamWorkspaceOrg(ctx.org)) redirect(`/${ctx.org.slug}/coaches`);
  if (isTournamentOnlyWorkspace(ctx.org)) redirect(`/${ctx.org.slug}/admin/tournaments`);
  if (!hasModuleEntitlement(ctx.org, 'module_events')) redirect(`/${ctx.org.slug}/admin`);
  if (!opensEvents({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org)) {
    // Not theirs: the owner gives it in Manage member (a team limit doesn't bar it — lib/club-events-place.ts).
    return <NotYoursScreen {...await notYoursScreenProps(ctx, 'events')} />;
  }
  return <EventsFrame>{children}</EventsFrame>;
}
