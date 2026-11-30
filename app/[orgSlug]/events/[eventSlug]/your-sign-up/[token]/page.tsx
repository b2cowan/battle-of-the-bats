import type { Metadata } from 'next';
import { forwardToOwnAddress } from '@/lib/club-forward';
import { clubPageMetadata, getClubSiteContent } from '@/lib/club-page-meta';
import { orgLinks } from '@/lib/org-links';
import { getOrgPrivacyPolicyHref } from '@/lib/privacy-policy';
import { readEventSignupMine } from '@/lib/club-event-public-server';
import { EVENT_SIGNUP_WORDS as SW, familyCanEnd, signupTakesChanges, signupWhenLine } from '@/lib/club-event-signup';
import { eventPagePath } from '@/lib/club-event-public';
import PublicPage from '@/components/public/PublicPage';
import kit from '@/components/public/ClubKit.module.css';
import parts from '@/components/public/PublicParts.module.css';
import YourEventSignup from '@/components/public/YourEventSignup';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string; token: string }> };

/** Never indexed, never previewed with a family's words (Session 1 ruling 4). */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { orgSlug } = await params;
  const meta = await clubPageMetadata(orgSlug, () => SW.mine.title, { path: '/events' });
  return { ...meta, robots: { index: false, follow: false } };
}

/**
 * /{club}/events/{event}/your-sign-up/{token} — A FAMILY'S OWN EVENT SIGN-UP (Board Ready Stage 5 Part 3 Session 3; ruling 5;
 * drawing tab 6). No sign-in: the signed link opens one sign-up, until 30 days after the event. Anything it can't open —
 * a mangled or old link, a Club staff or deleted event, a plan without Events, the hold — reads "This link no longer works",
 * the same for every reason (the house league's words). The club site's frame wraps it, as every club page.
 */
export default async function YourEventSignupPage({ params }: Params) {
  const { orgSlug, eventSlug, token } = await params;
  await forwardToOwnAddress(orgSlug, `/events/${eventSlug}/your-sign-up/${token}`);
  const found = await readEventSignupMine(orgSlug, eventSlug, token);
  if (!found || !found.mine.ok) {
    // The words never say why.
    return (
      <PublicPage frame="club" width="form">
        <div className={kit.nameBlock}>
          <h1 className={kit.pageName}>{SW.mine.noLongerTitle}</h1>
          <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}>{SW.mine.noLongerBody}</p>
        </div>
      </PublicPage>
    );
  }
  const { org, event, mine, box, form } = found;
  const href = await orgLinks(orgSlug);
  const site = await getClubSiteContent(org.id);
  return (
    <PublicPage frame="club" width="form">
      <YourEventSignup
        clubName={org.name} eventName={event.name} whenShort={signupWhenLine(event)} contactEmail={site?.contactEmail ?? null}
        mine={mine.signup} questions={form.questions} stamp={form.stamp}
        canChange={signupTakesChanges(event)}
        canEnd={familyCanEnd(event)}
        cancelled={!!event.cancelledAt}
        signUpHref={box.kind === 'open' ? href(`${eventPagePath(eventSlug)}/sign-up`) : null}
        eventHref={href(eventPagePath(eventSlug))}
        privacyHref={getOrgPrivacyPolicyHref(org)}
        apiUrl={`/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/your-sign-up/${encodeURIComponent(token)}`}
      />
    </PublicPage>
  );
}
