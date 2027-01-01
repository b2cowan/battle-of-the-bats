import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { forwardToOwnAddress } from '@/lib/club-forward';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { clubPageMetadata, getClubSiteContent } from '@/lib/club-page-meta';
import { orgLinks } from '@/lib/org-links';
import { tournamentToday } from '@/lib/timezone';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { campsOpen } from '@/lib/camps-open';
import { campHasReceipts } from '@/lib/club-camp-receipt-server';
import { readClubEventPage, readEventPageBox, readEventPageCampBox } from '@/lib/club-event-public-server';
import { eventSponsorsFor } from '@/lib/club-sponsorships-server';
import { PUBLIC_EVENT_WORDS, eventIsSearchable, eventPagePath, eventPreviewLine, publicEventState } from '@/lib/club-event-public';
import { eventCard, shareCardPath } from '@/lib/club-share';
import ClubEventPageView, { ClubEventEndedView } from '@/components/public/ClubEventPageView';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string }> };

/**
 * The tab, the link preview and search (Session 1 ruling 4): a coming event names itself ("Year-end banquet · Riverdale Minor
 * Ball"), its line is the day and the place (never About) and its card is the event's; it is indexed. Cancelled keeps the
 * event's card and is not indexed. Ended is the club's card under "This event has ended", not indexed. Every address that
 * shows nothing reads the same as any other: the club's name, the card route's neutral card, not indexed.
 */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { orgSlug, eventSlug } = await params;
  const found = await readClubEventPage(orgSlug, eventSlug).catch(() => null);
  const state = found ? publicEventState(found.event, found.today) : null;
  const meta = await clubPageMetadata(orgSlug, () => {
    if (!found || !state) return { name: null, card: { path: shareCardPath.event(orgSlug, eventSlug, null), alt: '' } };
    if (state === 'ended') return PUBLIC_EVENT_WORDS.endedTitle;
    const e = found.event;
    return {
      name: e.name,
      description: eventPreviewLine(e),
      // A preview club's card is the neutral one (the card route), so its words name nothing either.
      card: { path: shareCardPath.event(orgSlug, eventSlug, e), alt: found.org.isPreview ? '' : eventCard(found.org.name, e).alt },
    };
  }, { path: `/events/${eventSlug}` });
  return state && eventIsSearchable(state) ? meta : { ...meta, robots: { index: false, follow: false } };
}

/**
 * /{club}/events/{name}-{year} — A CLUB EVENT'S OWN PAGE (Board Ready Stage 5 Part 3 Session 2; Session 1 rulings 2 and 3).
 * The shareable link every Everyone event has, so an event works before the club site lists it. The club's page rule first
 * (`requirePublicClubPage(…, 'events')`: the site switch, the plan's Events and the release hold), then the event's public
 * read (an Everyone event only). Anything else is the club site's page-not-found, the same for all five reasons.
 */
export default async function ClubEventPage({ params }: Params) {
  const { orgSlug, eventSlug } = await params;
  await forwardToOwnAddress(orgSlug, `/events/${eventSlug}`);
  await requirePublicClubPage(orgSlug, 'events');
  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found) notFound();
  // "Has it ended" on the club's own day (Club time zone 2D), as the sitemap and the club's lists already decide it.
  const { org, event, today } = found;
  const state = publicEventState(event, today);
  // The database charges the early-bird price on Toronto's day, so the price this page names is read on that same day: a
  // family is never shown a price it isn't charged (listed for Stage 3b in the Club time zone plan).
  const priceDay = tournamentToday(); // tz-default: enforced by club_camp_signup_place (mig 666) until Stage 3b
  const href = await orgLinks(orgSlug);
  const linkPath = `/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/email-my-link`;
  if (state === 'ended') {
    // Stage 7 Session 4 (C13): a paid camp's page keeps one more door, its receipts, for as long as the records are kept.
    const receipts = event.camp && await campHasReceipts(org.id, event.id) ? { apiUrl: linkPath, name: event.name, endedOn: event.endsOn } : null;
    return <ClubEventEndedView clubName={org.name} homeHref={href()} receipts={receipts} />;
  }
  // The club's public-site contact (Admin › Public site, "Families' questions go to"), as every club page reads it; the
  // sign-up box counted now (Session 3B).
  const [site, box, sponsors, campBox] = await Promise.all([
    getClubSiteContent(org.id), readEventPageBox(event, org.id),
    // A sponsor read that fails leaves the page without the line, never without the page (as the division line's).
    state === 'coming' ? eventSponsorsFor(org.id, event.id).catch(() => []) : Promise.resolve([]),
    // Board Ready Stage 7 Session 3: a camp's own box (each session's spots), behind the camps hold.
    event.camp ? readEventPageCampBox(event, org.id) : Promise.resolve(null),
  ]);
  // Session 4B Session 2 (ruling 6): "Already signed up? Email me my link", behind the paid events switch (the 2026-12-10 Privacy version covers it).
  // A camp's own is behind the camps hold (Stage 7 Session 4). A cancelled camp keeps it once someone has paid: its sign-ups go 30 days
  // after the cancel, and the receipts have no other door until the camp's last day.
  const linkOpen = event.camp ? campsOpen() && (state !== 'cancelled' || await campHasReceipts(org.id, event.id)) : paidEventsOpen();
  const linkApiUrl = linkOpen ? linkPath : null;
  return (
    <ClubEventPageView event={event} state={state} clubName={org.name} contactEmail={site?.contactEmail ?? null}
      box={box} campBox={campBox} signUpHref={href(`${eventPagePath(eventSlug)}/sign-up`)} linkApiUrl={linkApiUrl} sponsors={sponsors} orgSlug={org.slug} priceDay={priceDay} />
  );
}
