import 'server-only';
/**
 * EVERY EMAIL ABOUT A CAMP SIGN-UP — the one sender (Board Ready Stage 7 Sessions 3 and 4; /legal MUST 1). An account notice in the
 * club's band with the Your sign-up button only: no child's name, no year of birth. The words are the callers'
 * (lib/club-camp-signup.ts, lib/club-camp-money-words.ts). Its own module, so the sign-up, the money and the refunds share it
 * without importing one another.
 *
 * Once the clean-up has taken the sign-up, a money email's button opens the paid record's receipts instead (C13; a 30-day link).
 */
import { supabaseAdmin } from './supabase-admin';
import { sendTransactionalEmail } from './platform-email-templates';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import { familySenderName } from './email-club-identity';
import { sendFamilyServiceBatch } from './family-email';
import type { UnloggedEmailKind } from './email-kinds';
import { signupNoticeHtml } from './family-signup-mail';
import { campReceiptsToken, campSignupPath, campSignupToken } from './club-camp-link';
import { CAMP_SIGNUP_WORDS as W } from './club-camp-signup';
import { CAMP_MONEY_WORDS as MW } from './club-camp-money-words';
import { readEventPagePaths } from './club-events-server';
import { signupLinkWorks } from './club-event-signup';
import { tournamentToday } from './timezone';
import type { ClubEvent } from './club-events';

type Org = { id: string; name: string; slug: string };

export type MailSignup = { id: string; ref: string; contactEmail: string; linkVersion: number };
export type CampMailKey = 'club_camp_signup' | 'club_camp_accepted' | 'club_camp_declined' | 'club_camp_offer' | 'club_camp_offer_lapsed'
  | 'club_camp_session_moved' | 'club_camp_session_cancelled' | 'club_camp_session_back_on' | 'club_camp_cancelled' | 'club_camp_back_on'
  | 'club_camp_signup_link'
  // Owner 2026-12-25: the club moved a child to another session, or put them on the waitlist.
  | 'club_camp_child_moved' | 'club_camp_waitlisted' | 'club_camp_taken_off'
  // Session 4: the money.
  | 'club_camp_payment_received' | 'club_camp_payment_clearing' | 'club_camp_payment_returned' | 'club_camp_payment_taken_back'
  | 'club_camp_refund' | 'club_camp_refund_didnt_reach' | 'club_camp_refund_recorded' | 'club_camp_withdraw_answer' | 'club_camp_receipts_link'
  // Session 5 second half (C21).
  | 'club_camp_rest_reminder';

/** The camp page's own address word ("summer-skills-camp-2027"), or null when it has none (then no link can be built). */
export async function eventSlugOf(orgId: string, eventId: string): Promise<string | null> {
  const path = (await readEventPagePaths(orgId, [eventId])).get(eventId);
  return path ? path.replace(/^\/events\//, '') : null;
}

export type Face = Awaited<ReturnType<typeof systemMailFace>>;
/** One camp email: whose, and its words. */
export type CampMail = { to: MailSignup; subject: string; heading: string; body: string; more?: string[] };
/** What every email of one camp shares, read once: its club, its address and the club's band. */
export type CampMailFrom = { org: Org; slug: string | null; face: Face };

const readMailFace = (orgId: string): Promise<Face> => readClubEmailOrg(orgId).then(systemMailFace);

/**
 * An account notice in the club's band, the Your sign-up link only, no child's name, no year (/legal MUST 1; C5). Null when
 * no link can be built (no secret, no address): never an email with a dead button.
 */
function campMailHtml(c: CampMailFrom, m: CampMail): string | null {
  const token = campSignupToken(m.to.id, m.to.linkVersion);
  if (!token || !c.slug) return null;
  return signupNoticeHtml({
    heading: m.heading, body: m.body, paragraphs: m.more, buttonLabel: W.email.button, path: campSignupPath(c.org.slug, c.slug, token),
    small: W.email.small, reference: W.email.reference(m.to.ref), clubName: c.org.name, reason: W.email.because, face: c.face,
  });
}

/** One email to one sign-up. Built only (`builtInOnly`): a customised template could add a name. False when it didn't go. */
export async function sendCampMail(org: Org, event: Pick<ClubEvent, 'id' | 'name'>, key: CampMailKey, m: CampMail, known?: CampMailFrom): Promise<boolean> {
  let from = known;
  if (!from) {
    const [slug, face] = await Promise.all([eventSlugOf(org.id, event.id), readMailFace(org.id)]);
    from = { org, slug, face };
  }
  const html = campMailHtml(from, m);
  if (!html) return false;
  const sent = await sendTransactionalEmail({
    key, orgId: org.id, to: m.to.contactEmail, vars: { eventName: event.name },
    defaultSubject: m.subject, defaultHtml: html,
    family: from.face ? { face: from.face, reason: W.email.because } : undefined,
    builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}

/**
 * A list of camp emails through the provider's batch door (a hundred to a request: one request each would meet its per-second
 * limit partway through a real list, the event notices' rule). Which went, in the list's order.
 */
export async function sendCampBatch(c: CampMailFrom, kind: CampMailKey & UnloggedEmailKind, mails: readonly CampMail[]): Promise<boolean[]> {
  const going = mails.flatMap((m, i) => {
    const html = campMailHtml(c, m);
    return html ? [{ i, message: { to: m.to.contactEmail, subject: m.subject, html } }] : [];
  });
  const done = await sendFamilyServiceBatch({
    kind, orgId: c.org.id, messages: going.map(g => g.message),
    fromName: c.face ? familySenderName(c.face.club.name) : null, replyTo: c.face?.replyTo ?? null,
  });
  const went = mails.map(() => false);
  going.forEach((g, n) => { went[g.i] = done[n]?.status !== 'provider_error'; });
  return went;
}

/** The receipts link's number, for a record given without it. */
async function receiptsVersionOf(recordId: string): Promise<number> {
  const { data } = await supabaseAdmin.from('club_camp_records').select('link_version').eq('id', recordId).maybeSingle();
  return Number((data as { link_version: number } | null)?.link_version) || 0;
}

/** A camp's paid record, as an email about its money needs it. */
export type CampMailRecord = {
  id: string; org_id: string; event_id: string | null; signup_id: string | null; ref: string; camp_name: string; contact_email: string | null;
  /** The receipts link's number (Session 5 second half: "Email me my link" moves it on); read here when not given and needed. */
  link_version?: number;
};

/**
 * One email about a camp's money, to the address on its record: with the Your sign-up button while that link works (until 30 days
 * after the camp), the receipts' button after that. False when it didn't go (no address, no link, the send failed).
 */
export async function sendCampRecordMail(org: Org, r: CampMailRecord, key: CampMailKey,
  m: { subject: string; heading: string; body: string; more?: readonly string[]; extraHtml?: string; because?: string }): Promise<boolean> {
  if (!r.contact_email || !r.event_id) return false;
  const [slug, face, version, camp] = await Promise.all([
    eventSlugOf(org.id, r.event_id), readMailFace(org.id),
    r.signup_id ? supabaseAdmin.from('club_camp_signups').select('link_version').eq('id', r.signup_id).maybeSingle()
      .then(({ data }) => (data as { link_version: number } | null)?.link_version ?? null) : Promise.resolve(null),
    supabaseAdmin.from('club_events').select('ends_on').eq('id', r.event_id).maybeSingle(),
  ]);
  if (!slug) return false;
  const works = !!camp.data && signupLinkWorks({ endsOn: camp.data.ends_on as string }, tournamentToday());
  const signup = works && r.signup_id && version != null ? campSignupToken(r.signup_id, version) : null;
  const token = signup ?? campReceiptsToken(r.id, r.link_version ?? await receiptsVersionOf(r.id));
  if (!token) return false;
  const because = m.because ?? MW.email.because;
  const html = signupNoticeHtml({
    heading: m.heading, body: m.body, paragraphs: m.more, extraHtml: m.extraHtml,
    buttonLabel: signup ? W.email.button : MW.email.receiptsLink.button, path: campSignupPath(org.slug, slug, token),
    small: signup ? W.email.small : MW.email.receiptsLink.small, reference: W.email.reference(r.ref), clubName: org.name, reason: because, face,
  });
  const sent = await sendTransactionalEmail({
    key, orgId: org.id, to: r.contact_email, vars: { eventName: r.camp_name }, defaultSubject: m.subject, defaultHtml: html,
    family: face ? { face, reason: because } : undefined, builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}
