import type { Metadata } from 'next';
import { forwardToOwnAddress } from '@/lib/club-forward';
import { clubPageMetadata, getClubSiteContent } from '@/lib/club-page-meta';
import { orgLinks } from '@/lib/org-links';
import { getOrgPrivacyPolicyHref } from '@/lib/privacy-policy';
import { readCampSignupMine, readClubEventPage, readEventSignupMine } from '@/lib/club-event-public-server';
import { EVENT_SIGNUP_WORDS as SW, familyCanEnd, signupLinkWorks, signupTakesChanges, signupWhenLine } from '@/lib/club-event-signup';
import { eventPagePath } from '@/lib/club-event-public';
import PublicPage from '@/components/public/PublicPage';
import kit from '@/components/public/ClubKit.module.css';
import parts from '@/components/public/PublicParts.module.css';
import YourEventSignup from '@/components/public/YourEventSignup';
import LeftPage from '@/components/public/ClubEventLeftPage';
import { EventPaidNote } from '@/components/public/ClubEventPaidBack';
import EventEmailMyLinkForm from '@/components/public/EventEmailMyLinkForm';
import { EVENT_LINK_WORDS as LW } from '@/lib/club-event-move-words';
import { PAID_WORDS as PW, keptFixedRefundLine } from '@/lib/club-event-paid-words';
import { lateBecauseCancelled } from '@/lib/club-event-card';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { tournamentToday } from '@/lib/timezone';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { landCheckoutSession } from '@/lib/online-payment-landing';
import { retrieveCheckout } from '@/lib/stripe-connect';
import { sameSignupLink, signupOfLink } from '@/lib/club-event-signup-link';
import YourCampSignup from '@/components/public/YourCampSignup';
import { CAMP_SIGNUP_WORDS as CS, type MyCampSignup } from '@/lib/club-camp-signup';
import { openCampSignup } from '@/lib/club-camp-signup-server';
import { readCampAnswers, readCampFamilyPhotos } from '@/lib/club-camp-family-edit';
import { campOfPayment } from '@/lib/club-camp-money-server';
import { readCampFamilyMoney } from '@/lib/club-camp-money-view-server';
import { readCampReceiptsPage } from '@/lib/club-camp-receipt-server';
import { CAMP_MONEY_WORDS as CM } from '@/lib/club-camp-money-words';
import CampReceiptsPageView from '@/components/public/CampReceiptsPageView';

type EventReturn =
  | { kind: 'mine'; signupId: string; email: string; copySent: boolean }
  | { kind: 'late'; eventName: string; chargeCents: number; rail: 'card' | 'bank_debit'; club: string;
    /** Stripe accepted the refund (its id is kept and it hasn't failed): only then does the page say "refunded" (/legal MUST 5). */
    accepted: boolean;
    /** The refund failed: only then is it the club's to return. Until either, "We are refunding" (Session 4A review i). */
    failed: boolean;
    /** The event was cancelled while the family paid (the landing's reason): its own words (Session 4A review i). */
    cancelled: boolean };

/** The token at the end of a return address's path; '' for anything that isn't one. */
const linkOfReturnAddress = (url: string): string => {
  try { return decodeURIComponent(new URL(url).pathname.split('/').pop() ?? ''); } catch { return ''; }
};

/** `?paid={session}`: the session must be a club event's; it is landed now (idempotent) and read back. Never trusted alone:
 *  the record's own state decides every word the page says. */
async function readEventReturn(sp: Record<string, string | string[] | undefined>, orgSlug: string, eventSlug: string, token: string): Promise<EventReturn | null> {
  const session = typeof sp.paid === 'string' && /^cs_[A-Za-z0-9_]{6,200}$/.test(sp.paid) ? sp.paid : null;
  if (!session) return null;
  const { data: op } = await supabaseAdmin.from('online_payments').select('id, stripe_account_id, club_event_payment_id, flow, total_amount, rail, land_error')
    .eq('stripe_checkout_session_id', session).maybeSingle();
  if (!op || op.flow !== 'event' || !op.club_event_payment_id) return null;
  // Only a payment for THIS event's page is landed or said here (/review 2026-12-01 finding 7): a session id from another event
  // or club reads nothing.
  const page = await readClubEventPage(orgSlug, eventSlug);
  const { data: rec } = await supabaseAdmin.from('club_event_payments').select('event_id, org_id, signup_id').eq('id', op.club_event_payment_id as string).maybeSingle();
  if (!page || !rec || rec.event_id !== page.event.id || rec.org_id !== page.org.id) return null;
  // Only the link the payment was made from reads it (Online payments, one standard, Stage 0 B17), as the house league's return
  // does: the record's sign-up while it has one. A late payment's sign-up was cleaned up (its id is emptied), so the address
  // Stripe was told to come back to, built from the family's own link at the press, names it.
  if (rec.signup_id) {
    if (signupOfLink(token) !== String(rec.signup_id).toLowerCase()) return null;
  } else {
    const s = await retrieveCheckout(op.stripe_account_id as string, session).catch(() => null);
    const theirs = s?.success_url ? linkOfReturnAddress(s.success_url) : '';
    if (!theirs || !sameSignupLink(theirs, token)) return null;
  }
  await landCheckoutSession(op.stripe_account_id as string, session).catch(e =>
    console.error('[your-sign-up] the return could not land the payment (the webhook will):', e instanceof Error ? e.message : String(e)));
  const [{ data: m }, { data: late }] = await Promise.all([
    supabaseAdmin.from('club_event_payments').select('signup_id, contact_email, copy_emailed_at, event_name, seller_name').eq('id', op.club_event_payment_id as string).maybeSingle(),
    supabaseAdmin.from('club_event_refunds').select('id, status, stripe_refund_id').eq('online_payment_id', op.id as string).eq('reason', 'late_payment').maybeSingle(),
  ]);
  if (late) return { kind: 'late', eventName: (m?.event_name as string | undefined) ?? '', chargeCents: Math.round(Number(op.total_amount) * 100), rail: (op.rail as 'card' | 'bank_debit') ?? 'card',
    club: (m?.seller_name as string | undefined) ?? '', accepted: !!late.stripe_refund_id && late.status !== 'failed', failed: late.status === 'failed',
    cancelled: lateBecauseCancelled(op.land_error as string | null) };
  return m?.contact_email && m.signup_id ? { kind: 'mine', signupId: m.signup_id as string, email: m.contact_email as string, copySent: !!m.copy_emailed_at } : null;
}

/**
 * A camp's `?paid={session}` (Stage 7 Session 4): only a payment made from THIS sign-up is landed (the webhook's own idempotent
 * landing) and said; a session id from anywhere else reads nothing. The record's state after it decides the line.
 */
async function readCampReturn(sp: Record<string, string | string[] | undefined>, mine: MyCampSignup): Promise<{ line: string } | null> {
  const session = typeof sp.paid === 'string' && /^cs_[A-Za-z0-9_]{6,200}$/.test(sp.paid) ? sp.paid : null;
  if (!session) return null;
  const { data: op } = await supabaseAdmin.from('online_payments').select('id, stripe_account_id, flow').eq('stripe_checkout_session_id', session).maybeSingle();
  if (!op || op.flow !== 'camp' || (await campOfPayment(op.id as string))?.signupId !== mine.id) return null;
  await landCheckoutSession(op.stripe_account_id as string, session).catch(e =>
    console.error('[your-sign-up] the return could not land the camp payment (the webhook will):', e instanceof Error ? e.message : String(e)));
  const { data: pay } = await supabaseAdmin.from('club_camp_payments').select('state, amount_cents, fee_cents, fee_payer').eq('online_payment_id', op.id as string).maybeSingle();
  if (pay?.state === 'paid') return { line: CM.back.paid((pay.amount_cents as number) + (pay.fee_payer === 'family' ? pay.fee_cents as number : 0)) };
  return pay?.state === 'clearing' ? { line: CM.back.bank } : pay?.state === 'open' ? { line: CM.back.confirming } : null;
}

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string; token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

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
export default async function YourEventSignupPage({ params, searchParams }: Params) {
  const { orgSlug, eventSlug, token } = await params;
  const sp = await searchParams;
  await forwardToOwnAddress(orgSlug, `/events/${eventSlug}/your-sign-up/${token}`);
  // Board Ready Stage 7 Session 3 (C16): a camp's sign-up opens by its own link, behind the camps hold.
  const camp = await readCampSignupMine(orgSlug, eventSlug, token);
  if (camp) {
    const apiUrl = `/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/your-sign-up/${encodeURIComponent(token)}`;
    if (!camp.mine.ok) {
      // Session 4 (C13): the receipts link "Email me my link" sends once the sign-up's own link has stopped.
      const kept = await readCampReceiptsPage(camp.org.id, camp.event.id, token);
      if (kept) return <PublicPage frame="club" width="form"><CampReceiptsPageView page={kept} receiptUrl={`${apiUrl}/receipt`} /></PublicPage>;
      return (
        <PublicPage frame="club" width="form">
          <div className={kit.nameBlock}>
            <h1 className={kit.pageName}>{CS.mine.noLongerTitle}</h1>
            <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}>{CS.mine.noLongerBody}</p>
          </div>
        </PublicPage>
      );
    }
    const href = await orgLinks(orgSlug);
    // Session 4: a payment that just finished is recorded first, so the sign-up is read as it stands after it (an offer it kept).
    const back = await readCampReturn(sp, camp.mine.signup);
    const again = back ? await openCampSignup(token, { orgId: camp.org.id, event: camp.event }) : camp.mine;
    const mine = again.ok ? again.signup : camp.mine.signup;
    const at = { org: camp.org, event: camp.event, mine };
    // The answers and the photo row are left out when they can't be read: paying, or keeping an offered spot, never waits on them.
    const leftOut = (e: unknown) => { console.error('[camp-signup] a family’s answers could not be read (left out):', e instanceof Error ? e.message : 'no message'); return null; };
    const [money, answers, photos] = await Promise.all([readCampFamilyMoney(camp.org, camp.event, mine), readCampAnswers(at).catch(leftOut), readCampFamilyPhotos(at).catch(leftOut)]);
    return (
      <PublicPage frame="club" width="form">
        <YourCampSignup clubName={camp.org.name} campName={camp.event.name} mine={mine} money={money} answers={answers} photos={photos} back={back ?? (sp.left === '1' ? 'left' : null)}
          campHref={href(eventPagePath(eventSlug))}
          signUpHref={camp.box.kind === 'open' ? href(`${eventPagePath(eventSlug)}/sign-up`) : null}
          takesSignups={signupTakesChanges(camp.event)} apiUrl={apiUrl} />
      </PublicPage>
    );
  }
  // Part 4 Session 3: back from Stripe's page. Paid: it is landed now if the webhook hasn't yet (the same idempotent landing),
  // so the page says what is true. Left: the page closes and no sign-up is made (`LeftPage`, which asks the server).
  const back = paidEventsOpen() && onlinePaymentsOn() ? await readEventReturn(sp, orgSlug, eventSlug, token) : null;
  const found = await readEventSignupMine(orgSlug, eventSlug, token);
  if (back?.kind === 'late') {
    return (
      <PublicPage frame="club" width="form">
        <div className={kit.nameBlock}>
          <h1 className={kit.pageName}>{back.accepted ? PW.online.lateEmail.subject(back.eventName) : PW.online.lateEmail.failedSubject(back.eventName)}</h1>
          <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}>{back.accepted
            ? (back.cancelled ? PW.online.back.lateCancelled(back.club, back.eventName, back.chargeCents, back.rail)
              : PW.online.lateEmail.body(back.eventName, back.chargeCents, back.rail))
            : back.failed ? PW.online.back.lateFailed(back.eventName, back.club, back.cancelled)
              : PW.online.back.lateNotYet(back.eventName, back.chargeCents, back.cancelled ? back.club : null)}</p>
        </div>
      </PublicPage>
    );
  }
  // ?left=1 is a claim the address makes, not a fact: a sign-up the record already counts as paid or clearing never reads
  // "Nothing was charged" (One app S3, 2026-12-16: the store app lands here when the family closes Stripe's tab, which can be
  // after paying). The record wins and the ordinary page, which says Paid, is shown.
  const settled = !!found?.mine.ok && (found.mine.signup.money?.state === 'paid' || found.mine.signup.money?.state === 'clearing');
  if (sp.left === '1' && paidEventsOpen() && !settled) {
    const href = await orgLinks(orgSlug);
    const live = !!found?.mine.ok && found.mine.signup.money?.state === 'held' && !!found.mine.signup.money.rail;
    return (
      <PublicPage frame="club" width="form">
        <LeftPage apiUrl={live ? `/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/your-sign-up/${encodeURIComponent(token)}` : null}
          eventHref={href(eventPagePath(eventSlug))} />
      </PublicPage>
    );
  }
  if (!found || !found.mine.ok) {
    // The words never say why. Session 4B Session 2 (ruling 6; drawing tab 5): while paid events are open, the family can have
    // its link sent again from here (the same answer whether or not the address has a sign-up).
    const linkAgain = paidEventsOpen() && !!found;
    // /legal 4B S1: once the links have stopped (30 days after the event) there is nothing to send, so no form: who to ask instead.
    // Toronto's day, as the link's door and the emails that carry the link read it (Club time zone plan, 2D review).
    if (linkAgain && found && !signupLinkWorks(found.event, tournamentToday())) { // tz-default: the link's 30 days, which the camp and event emails (Stage 3) and the club's Send the link again (Stage 4) also judge
      const site = await getClubSiteContent(found.org.id);
      return (
        <PublicPage frame="club" width="form">
          <div className={kit.nameBlock}>
            <h1 className={kit.pageName}>{LW.endedTitle}</h1>
            <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}>{site?.contactEmail ? `${LW.endedBody(found.org.name)} Questions? Write to ${site.contactEmail}.` : LW.endedBody(found.org.name)}</p>
          </div>
        </PublicPage>
      );
    }
    return (
      <PublicPage frame="club" width="form">
        <div className={kit.nameBlock}>
          <h1 className={kit.pageName}>{SW.mine.noLongerTitle}</h1>
          <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}>{linkAgain ? LW.deadLine : SW.mine.noLongerBody}</p>
        </div>
        {linkAgain && found && (
          <EventEmailMyLinkForm variant="dead" eventName={found.event.name} clubName={found.org.name}
            apiUrl={`/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/email-my-link`} />
        )}
      </PublicPage>
    );
  }
  const { org, event, mine, box, form } = found;
  const href = await orgLinks(orgSlug);
  const site = await getClubSiteContent(org.id);
  const m = mine.signup.money;
  // Session 4B: Ask to withdraw shows the sign-up's own refund policy and its fixed line (the payment record's words, frozen).
  const withdrawOpen = paidEventsOpen();
  const paidRecord = withdrawOpen && m?.state === 'paid' ? m : null;
  // The return's one line (/legal 5): what went through, where the copy went, or that it is being confirmed.
  // Only this link's own sign-up's return is said (a session id from another sign-up says nothing here).
  const backLine = back?.kind === 'mine' && back.signupId === mine.signup.id && m?.rail
    ? (m.state === 'paid' && m.rail === 'card' ? (back.copySent ? PW.online.back.paid(m.chargeCents, back.email) : `${PW.online.back.paidNoCopy(m.chargeCents)} ${PW.online.back.noEmail}`)
      : m.state === 'clearing' ? (back.copySent ? PW.online.back.bank(back.email) : `${PW.online.back.bankNoCopy} ${PW.online.back.noEmail}`)
      : m.state === 'held' ? PW.online.back.confirming(back.email) : null)
    : null;
  // Back from this page goes to the event page, not the emptied form (owner 2026-12-16). `left` + settled is the store app
  // closing Stripe's tab after the family paid.
  const justPaid = !!backLine || (sp.left === '1' && settled);
  return (
    <PublicPage frame="club" width="form">
      {justPaid && <EventPaidNote eventHref={href(eventPagePath(eventSlug))} />}
      {backLine && (
        <div className={kit.nameBlock}>
          <h1 className={kit.pageName}>{m?.state === 'clearing' ? PW.online.back.bankTitle : PW.online.back.paidTitle}</h1>
          <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }} role="status">{backLine}</p>
        </div>
      )}
      <YourEventSignup
        clubName={org.name} eventName={event.name} whenShort={signupWhenLine(event)} contactEmail={site?.contactEmail ?? null}
        mine={mine.signup} questions={form.questions} stamp={form.stamp}
        canChange={signupTakesChanges(event)}
        canEnd={familyCanEnd(event)}
        cancelled={!!event.cancelledAt}
        signUpHref={box.kind === 'open' ? href(`${eventPagePath(eventSlug)}/sign-up`) : null}
        eventHref={href(eventPagePath(eventSlug))}
        privacyHref={getOrgPrivacyPolicyHref(org)}
        withdrawOpen={withdrawOpen}
        refundPolicy={paidRecord?.refundPolicy ?? null}
        refundFixedLine={paidRecord ? keptFixedRefundLine(paidRecord.refundFixedLine, paidRecord.sellerName) : null}
        apiUrl={`/api/public/events/${encodeURIComponent(orgSlug)}/${encodeURIComponent(eventSlug)}/your-sign-up/${encodeURIComponent(token)}`}
      />
    </PublicPage>
  );
}
