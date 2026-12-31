import { forwardToOwnAddress } from '@/lib/club-forward';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicTournamentPageData } from '@/lib/public-tournament-data';
import { orgLinks } from '@/lib/org-links';
import { publicGameDetailView } from '@/lib/public-game-detail';
import PublicGameDetails, { PublicGameUnavailable } from '@/components/public/PublicGameDetails';
import { getClubBySlug } from '@/lib/club-page-meta';
import { previewBandText, previewTitle } from '@/lib/preview-org';
import { publicFrameHost } from '@/lib/public-frame';
import { resolveOrgHomeHref } from '@/lib/module-entitlements';
import { getOrganizationBySlug } from '@/lib/db';
import { orgTimeZone } from '@/lib/timezone';

type GameDetailParams = Promise<{
  orgSlug: string;
  tournamentSlug: string;
  gameId: string;
}>;

export async function generateMetadata({ params }: { params: GameDetailParams }): Promise<Metadata> {
  try {
    const { orgSlug, tournamentSlug, gameId } = await params;
    const data = await getPublicTournamentPageData(orgSlug, tournamentSlug, 'schedule-preview');
    const game = data?.games.find(item => item.id === gameId);
    if (!data?.tournament || !game) return {};

    // A preview club (Track P): the share title and description say so; the tab already does, by the org layout's template.
    const club = await getClubBySlug(orgSlug);
    const view = publicGameDetailView(game, { ...data, requireFinalization: data.organization.requireScoreFinalization ?? true, timeZone: orgTimeZone(club) });
    const [away, home] = view.sides;
    const title = view.hasScore ? `${away.name} ${away.score} – ${home.score} ${home.name} · ${view.stateLabel}` : `${away.name} vs ${home.name}`;
    const description = [data.tournament.name, view.round, view.date,
      // Before the game the link says when; after, the score is its title (One app C4 ask 5).
      // dot-join-ok: a shared link's one-line description, plain text outside the page.
      ...(!view.hasScore && game.time ? [view.time] : []), view.field].join(' · ');
    if (club?.isPreview) {
      const shareTitle = previewTitle(title);
      const shareText = previewBandText(club.name);
      return { title, description: shareText, openGraph: { title: shareTitle, description: shareText }, twitter: { card: 'summary_large_image', title: shareTitle, description: shareText } };
    }
    return { title, description, openGraph: { title, description }, twitter: { card: 'summary_large_image', title, description } };
  } catch {
    return {};
  }
}

/** A game's page. The body is PublicGameDetails (Stage 8 Part 3b deleted the old body that rendered with the switch off). */
export default async function PublicGameDetailsPage({
  params,
}: {
  params: GameDetailParams;
}) {
  const { orgSlug, tournamentSlug, gameId } = await params;
  await forwardToOwnAddress(orgSlug, `/${tournamentSlug}/schedule/${gameId}`);
  // The host's address, started beside the page's own reads (One app C1-B, P3; the row below). The layout's own read of
  // the club (cached for the request). A failed read costs the row, never the page.
  const orgHomeHref = getOrganizationBySlug(orgSlug)
    .then(org => (org ? resolveOrgHomeHref(org) : null))
    .catch(() => null);
  // The club's clock, from the same cached read of the club (a failed read is Toronto's, never the page's).
  const clubZone = getClubBySlug(orgSlug).then(club => orgTimeZone(club), () => orgTimeZone(null));
  const data = await getPublicTournamentPageData(orgSlug, tournamentSlug, 'schedule-preview');
  if (!data) notFound();

  const orgHref = await orgLinks(orgSlug);
  const homeHref = orgHref(`/${tournamentSlug}`);

  if (!data.pageEnabled || !data.tournament) return <PublicGameUnavailable homeHref={homeHref} />;

  const game = data.games.find(item => item.id === gameId);
  if (!game) notFound();

  // The host, as the footer says it (One app C1-B, P3): inside the app, which draws no footer, it is the page's last row.
  // The layout's own rule (lib/public-frame.ts publicFrameHost); "Hosted by" opens the club, addressed as the footer's
  // door is.
  const frameHost = publicFrameHost(data.organization.name, data.tournament.name, await orgHomeHref);
  const host = frameHost?.kind === 'hosted' ? { ...frameHost, href: orgHref('') } : frameHost;

  return <PublicGameDetails game={game} data={data} orgSlug={orgSlug} tournamentSlug={tournamentSlug} orgHref={orgHref} host={host} timeZone={await clubZone} />;
}
