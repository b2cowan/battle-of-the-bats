import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { forwardToOwnAddress } from '@/lib/club-forward';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { clubPageMetadata } from '@/lib/club-page-meta';
import { orgLinks } from '@/lib/org-links';
import { getOrgPrivacyPolicyHref } from '@/lib/privacy-policy';
import { readClubEventPage, readEventSignupPage } from '@/lib/club-event-public-server';
import { EVENT_SIGNUP_WORDS as SW, signupWhenLine } from '@/lib/club-event-signup';
import { eventWhenLine } from '@/lib/club-events';
import { eventPagePath } from '@/lib/club-event-public';
import PublicPage from '@/components/public/PublicPage';
import { LeaveSpentSignupForm } from '@/components/public/ClubEventPaidBack';
import kit from '@/components/public/ClubKit.module.css';
import ClubEventSignupScreen from '@/components/public/ClubEventSignupScreen';
import { PAID_WORDS } from '@/lib/club-event-paid-words';
import css from '@/components/public/ClubEventSignup.module.css';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string }> };

/** Never indexed (Session 1 ruling 4: the sign-up form is not in search). The tab names the event. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { orgSlug, eventSlug } = await params;
  const found = await readClubEventPage(orgSlug, eventSlug).catch(() => null);
  const meta = await clubPageMetadata(orgSlug, () => (found ? SW.form.title(found.event.name) : null), { path: `/events/${eventSlug}/sign-up` });
  return { ...meta, robots: { index: false, follow: false } };
}

/**
 * /{club}/events/{event}/sign-up — A CLUB EVENT'S FREE SIGN-UP (Board Ready Stage 5 Part 3 Session 3; ruling 5; drawing tab 5).
 * The event page's rule first (the club's page rule, then an Everyone event, or the club site's page-not-found), then the
 * sign-up's own: open shows the form; full, closed or cancelled says so with the door back. No account.
 */
export default async function ClubEventSignupPage({ params }: Params) {
  const { orgSlug, eventSlug } = await params;
  await forwardToOwnAddress(orgSlug, `/events/${eventSlug}/sign-up`);
  await requirePublicClubPage(orgSlug, 'events');
  const found = await readEventSignupPage(orgSlug, eventSlug);
  if (!found) notFound();
  const { org, event, box, form } = found;
  const href = await orgLinks(orgSlug);
  const eventHref = href(eventPagePath(eventSlug));
  if (box.kind !== 'open') {
    // Part 4 ruling 24: a priced event reads "Sold out"; a free one keeps "This event is full."
    const line = box.kind === 'full' ? (box.soldOut ? PAID_WORDS.box.soldOut : SW.box.full)
      : box.kind === 'closed' && box.notOpen ? SW.box.notOpen : SW.form.nowClosed;
    return (
      <PublicPage frame="club" width="form">
        <LeaveSpentSignupForm eventHref={eventHref} />
        <Link href={eventHref} className={css.back}>← {SW.form.back(event.name)}</Link>
        <div className={kit.nameBlock}>
          <h1 className={kit.pageName}>{SW.form.title(event.name)}</h1>
          <p className={css.boxLine}>{line}</p>
        </div>
      </PublicPage>
    );
  }
  return (
    <PublicPage frame="club" width="form">
      <LeaveSpentSignupForm eventHref={eventHref} />
      <ClubEventSignupScreen
        clubName={org.name} eventName={event.name}
        whenLine={eventWhenLine(event)}
        whenShort={signupWhenLine(event)}
        spotsLeft={box.spotsLeft}
        questions={form.questions} stamp={form.stamp}
        postUrl={`/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/sign-up`}
        privacyHref={getOrgPrivacyPolicyHref(org)}
        eventHref={eventHref}
        mineBase={href(`${eventPagePath(eventSlug)}/your-sign-up/`)}
        price={box.price}
      />
    </PublicPage>
  );
}
