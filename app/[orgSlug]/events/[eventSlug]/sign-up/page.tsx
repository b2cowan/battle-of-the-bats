import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { forwardToOwnAddress } from '@/lib/club-forward';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { clubPageMetadata } from '@/lib/club-page-meta';
import { orgLinks } from '@/lib/org-links';
import { getOrgPrivacyPolicyHref } from '@/lib/privacy-policy';
import { readClubMailingAddress } from '@/lib/club-event-money-server';
import { readCampSignupPage, readClubEventPage, readEventSignupPage } from '@/lib/club-event-public-server';
import { EVENT_SIGNUP_WORDS as SW, signupWhenLine } from '@/lib/club-event-signup';
import { eventWhenLine } from '@/lib/club-events';
import { eventPagePath } from '@/lib/club-event-public';
import PublicPage from '@/components/public/PublicPage';
import { LeaveSpentSignupForm } from '@/components/public/ClubEventPaidBack';
import kit from '@/components/public/ClubKit.module.css';
import ClubEventSignupScreen from '@/components/public/ClubEventSignupScreen';
import { PAID_WORDS } from '@/lib/club-event-paid-words';
import css from '@/components/public/ClubEventSignup.module.css';
import ClubCampSignupForm from '@/components/public/ClubCampSignupForm';
import { campIsPriced, campPublicWho, isCampKind, sessionDaysLine, sessionPricePublic, sessionTimeLine, sortSessions } from '@/lib/club-event-camp';
import { CAMP_SIGNUP_WORDS as CS, bornWords } from '@/lib/club-camp-signup';
import { readCampTerms } from '@/lib/club-camp-terms-server';
import { getClubSiteContent } from '@/lib/club-page-meta';
import { photoQuestionContact } from '@/lib/club-photos';
import { tournamentToday } from '@/lib/timezone';
import type { Organization } from '@/lib/types';
import type { ClubEvent } from '@/lib/club-events';
import type { CampBox } from '@/lib/club-camp-signup';
import type { SignupFormView } from '@/lib/club-form-signup';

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
  // Board Ready Stage 7 Session 3: a camp or clinic signs up by its own form (C5 to C7), behind the camps hold.
  const camp = await readCampSignupPage(orgSlug, eventSlug);
  if (camp) return <CampSignupPage orgSlug={orgSlug} eventSlug={eventSlug} {...camp} />;
  const found = await readEventSignupPage(orgSlug, eventSlug);
  if (!found || isCampKind(found.event.kind)) notFound();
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
  // The seller's address beside "Sold by {club}" on the check step (/legal 2026-12-24): the club's public mailing address, if it has one.
  const sellerAddress = await readClubMailingAddress(org.id).catch(() => null);
  return (
    <PublicPage frame="club" width="form">
      <LeaveSpentSignupForm eventHref={eventHref} />
      <ClubEventSignupScreen
        clubName={org.name} sellerAddress={sellerAddress} eventName={event.name}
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

/** A camp's sign-up page (drawing tab 4): open shows the form; closed (or no box) says so with the door back. */
async function CampSignupPage({ orgSlug, eventSlug, org, event, box, form }: {
  orgSlug: string; eventSlug: string; org: Organization; event: ClubEvent; box: CampBox; form: SignupFormView;
}) {
  const href = await orgLinks(orgSlug);
  const campHref = href(eventPagePath(eventSlug));
  const camp = event.camp;
  if (!camp || box.kind !== 'open') {
    if (box.kind === 'none') notFound();
    return (
      <PublicPage frame="club" width="form">
        <Link href={campHref} className={css.back}>← {CS.form.back(event.name)}</Link>
        <div className={kit.nameBlock}>
          <h1 className={kit.pageName}>{CS.form.title(event.name)}</h1>
          <p className={css.boxLine}>{CS.form.nowClosed}</p>
        </div>
      </PublicPage>
    );
  }
  // The database charges the early-bird price on Toronto's day, so the price this page names is read on that same day: a
  // family is never shown a price it isn't charged (listed for Stage 3b in the Club time zone plan).
  const priceDay = tournamentToday(); // tz-default: enforced by club_camp_signup_place (mig 666) until Stage 3b
  const [site, photoContact, terms] = await Promise.all([
    getClubSiteContent(org.id), photoQuestionContact(org.id).catch(() => null), readCampTerms(org, event),
  ]);
  // Stage 7 Session 4: a priced camp's refund policy, read on the check step before the press; the sign-up keeps these words.
  const policy = terms && terms !== 'shut' ? { text: String(terms.refundPolicy), fixed: String(terms.refundFixedLine) } : null;
  return (
    <PublicPage frame="club" width="form">
      <ClubCampSignupForm
        clubName={org.name} campName={event.name} whenLine={eventWhenLine(event)} forWhom={campPublicWho(event.kind, camp.settings)}
        bornFrom={camp.settings.bornFrom} bornTo={camp.settings.bornTo} born={bornWords(camp.settings)}
        offerDays={camp.settings.offerDays} autoAccept={camp.settings.autoAccept} priced={campIsPriced(camp.sessions)} policy={policy}
        sessions={sortSessions(camp.sessions).flatMap(s => {
          const b = box.sessions[s.id];
          return b ? [{ id: s.id, name: s.name, days: sessionDaysLine(s), time: sessionTimeLine(s), price: sessionPricePublic(s, camp.settings, priceDay, camp.sessions), box: b }] : [];
        })}
        questions={form.questions} documents={form.documents} stamp={form.stamp}
        contactEmail={site?.contactEmail ?? null} photoContact={photoContact}
        postUrl={`/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/sign-up`}
        formUrl={`/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/form`}
        privacyHref={getOrgPrivacyPolicyHref(org)} campHref={campHref}
        mineBase={href(`${eventPagePath(eventSlug)}/your-sign-up/`)}
      />
    </PublicPage>
  );
}
