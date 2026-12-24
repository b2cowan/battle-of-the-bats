import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { isTournamentPagePath, tournamentWalled } from '@/lib/tournament-wall';
import { notYoursScreenProps } from '@/lib/not-yours-server';
import { NotYoursScreen } from '@/components/admin/kit/club/NotYoursScreen';

/**
 * THE TOURNAMENT WALL (⚖ Club seats Stage 4, ruling 13; legal MUST 9 — lib/tournament-wall.ts holds the rule). Every page of an
 * organization's tournaments, for a club member holding neither the Tournaments area nor any tournament control, renders the
 * page wall with its ask INSTEAD of the page — decided here on the server, before anything with a write control or a
 * tournament's name renders. The ask is for Tournaments (Manage member's row). The data routes keep refusing on their own.
 * A layout renders whenever its segment is entered, so a click from the club's pages meets it too (the admin layout, which
 * stays mounted, could not decide it). Everyone else gets the pages exactly as before.
 */
export default async function TournamentsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const ctx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  if (!ctx) redirect(`/auth/login?next=/${orgSlug}/admin/tournaments`);
  if (ctx.org.slug !== orgSlug) redirect(`/${ctx.org.slug}/admin/tournaments`);
  // The organization's own screens under this segment (Settings & access, Sponsors) keep their own gates and redirects.
  const onWallPage = isTournamentPagePath((await headers()).get('x-pathname'), `/${ctx.org.slug}/admin`);
  if (onWallPage && tournamentWalled({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org)) {
    return <NotYoursScreen {...await notYoursScreenProps(ctx, 'tournaments')} />;
  }
  return children;
}
