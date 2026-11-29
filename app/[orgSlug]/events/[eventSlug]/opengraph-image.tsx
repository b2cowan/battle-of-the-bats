import { clubHomeCard } from '@/lib/club-page-meta';
import { readClubEventPage } from '@/lib/club-event-public-server';
import { publicEventState } from '@/lib/club-event-public';
import { eventCard } from '@/lib/club-share';
import { tournamentToday } from '@/lib/timezone';
import { clubShareCard, neutralShareCard, SHARE_CARD_SIZE, SHARE_CARD_TYPE } from '@/lib/club-share-card-image';

/**
 * A club event's preview card (Board Ready Stage 5 Part 3 ruling 4): the shipped club card with the event's name over
 * "Sat, Jun 26, 2027 · Riverdale Minor Ball", in the club's colours. Names only: the card draws the club's logo and nothing
 * else, so no photo of a child can reach it. Ended is the club's own card; every address that shows nothing (a Club staff
 * event, a deleted or unknown one, no Events, the hold, a closed site) is the neutral card, the same for each.
 */
export const alt = 'The event';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;
// Drawn from the club's data now, never at build time (the org layout's force-dynamic does not reach a route file).
export const dynamic = 'force-dynamic';

export default async function Image({ params }: { params: Promise<{ orgSlug: string; eventSlug: string }> }) {
  const { orgSlug, eventSlug } = await params;
  const found = await readClubEventPage(orgSlug, eventSlug).catch(() => null);
  // A preview club (Track P) shares no card of its own: a pasted link must not show the club's name and logo as theirs.
  if (!found || found.org.isPreview) return neutralShareCard();
  const { org, event: e } = found;
  return clubShareCard(org, publicEventState(e, tournamentToday()) === 'ended' ? await clubHomeCard(org) : eventCard(org.name, e));
}
