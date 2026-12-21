import 'server-only';
/**
 * A CAMP SIGN-UP — the server's one door (Board Ready Stage 7 Session 3; plan BOARD_READY_PLAN.md §5 Stage 7; drawing
 * BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tabs 2 to 5; asks C1, C5 to C9, C11, C13, C16, C22, ruled A 2026-12-17).
 * Every read and write of `club_camp_signups` / `club_camp_children` / `club_camp_child_sessions` goes through here (mig 666's
 * functions do the writes, inside the camp's row lock; this file proves the request first and sends the emails).
 *
 *   · THE HOLD: every door asks `campsOpen()` first (tests/unit/camps-switch-guard.test.ts names this file). Shut, a family's
 *     door reads nothing and places nothing, and the club's doors answer as if no camp took sign-ups.
 *   · No account (C16): the signed link (`lib/club-camp-link.ts`) is the family's only key; every email carries only it and
 *     names no child (/legal MUST 1). A year of birth never leaves for a family's eyes or an email.
 *   · Counts are live, at the request (/legal: never cached). Spots, the line and the offers are decided in the database.
 *   · Every send is awaited, each in its own try: a change that saved is never refused because an email didn't go. An offer's
 *     and a lapse's email is claimed once (`offer_emailed_at` / `lapse_emailed_at`) and the claim is undone when the send
 *     fails, so the six-hourly job tries it again.
 */
import { supabaseAdmin } from './supabase-admin';
import { chunked, fetchAll, fetchAllIn } from './supabase-paging';
import { sendTransactionalEmail } from './platform-email-templates';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import { familySenderName } from './email-club-identity';
import { sendFamilyServiceBatch } from './family-email';
import type { UnloggedEmailKind } from './email-kinds';
import { signupNoticeHtml } from './family-signup-mail';
import { emptySignupFormView, eventFormId, signupFormView } from './club-form-server';
import type { SignupFormView } from './club-form-signup';
import { signupClosesAt, signupLinkWorks } from './club-event-signup';
import { campSignupPath, campSignupToken, payLinkSecret, readCampSignupToken } from './club-camp-link';
import { isCampKind, sortSessions, sessionDaysLine, type CampSession } from './club-event-camp';
import {
  CAMP_HOLDING, CAMP_LIVE, CAMP_SIGNUP_WORDS as W, familyStateWords, offerLastDay,
  type CampBox, type CampChildState, type MyCampChild, type MyCampSession, type MyCampSignup, type CampSessionBox,
} from './club-camp-signup';
import { campsOpen } from './camps-open';
import { readClubEvent, readEventPagePaths } from './club-events-server';
import { clockOf, type ClubEvent } from './club-events';
import { addCalendarDays, formatShortWeekdayDate, orgDayKey, tournamentToday, zonedWallClockToUtc } from './timezone';

type Org = { id: string; name: string; slug: string };

const day = (d: string) => formatShortWeekdayDate(d);

// ─── The sessions, counted now ─────────────────────────────────────────────────────────────────────────────────────

/** A session's own facts the event read doesn't carry: cancelled, and its live counts. */
export type CampSessionLive = { cancelledAt: string | null; held: number; waiting: number };

/** Each session's own facts from its row and its children's rows: who holds a spot (review, accepted, offered) and who waits. */
export function tallyCampSessions(sessions: readonly { id: string; cancelled_at: string | null }[],
  rows: readonly { session_id: string; state: CampChildState }[]): Map<string, CampSessionLive> {
  const out = new Map<string, CampSessionLive>(sessions.map(s => [s.id, { cancelledAt: s.cancelled_at, held: 0, waiting: 0 }]));
  for (const r of rows) {
    const s = out.get(r.session_id);
    if (!s) continue;
    if (r.state === 'waitlist') s.waiting += 1;
    else if (CAMP_HOLDING.includes(r.state)) s.held += 1;
  }
  return out;
}

/** Every session of a camp, counted at this request. */
export async function readCampSessionLive(eventId: string): Promise<Map<string, CampSessionLive>> {
  const [sessions, rows] = await Promise.all([
    fetchAll<{ id: string; cancelled_at: string | null }>((a, b) => supabaseAdmin
      .from('club_event_sessions').select('id, cancelled_at').eq('event_id', eventId).order('id').range(a, b)),
    fetchAll<{ session_id: string; state: CampChildState }>((a, b) => supabaseAdmin
      .from('club_camp_child_sessions').select('session_id, state').eq('event_id', eventId)
      .in('state', [...CAMP_LIVE]).order('id').range(a, b)),
  ]);
  return tallyCampSessions(sessions, rows);
}
/** When a session starts: its first day at its start time, in the club's zone (mig 666 `club_camp_session_starts_at`). */
export const sessionStartsAt = (s: Pick<CampSession, 'days' | 'startTime'>): string =>
  zonedWallClockToUtc([...s.days].sort()[0], s.startTime) ?? `${[...s.days].sort()[0]}T00:00:00Z`;

/**
 * THE CLUB'S WAITING CAMP SIGN-UPS (the brief's number: the sidebar's Events row and the Sign-ups tab). The unreviewed
 * rows' session ids, then those sessions' dates; no person's information is read. Counts what `campWaitingCount` counts:
 * a session that has started or was cancelled takes no decision. Throws on a read error.
 */
export async function countCampSignupsWaiting(orgId: string): Promise<number> {
  if (!campsOpen()) return 0;
  const rows = await fetchAll<{ session_id: string }>((a, b) => supabaseAdmin.from('club_camp_child_sessions')
    .select('id, session_id').eq('org_id', orgId).eq('state', 'review').order('id').range(a, b));
  if (rows.length === 0) return 0;
  const sessions = await fetchAllIn<{ id: string; days: string[]; start_time: string; cancelled_at: string | null }>(
    [...new Set(rows.map(r => r.session_id))], (chunk, a, b) => supabaseAdmin.from('club_event_sessions')
      .select('id, days, start_time, cancelled_at').eq('org_id', orgId).in('id', chunk).order('id').range(a, b));
  const now = new Date().toISOString();
  const open = new Set(sessions
    .filter(s => !s.cancelled_at && now < sessionStartsAt({ days: s.days, startTime: clockOf(s.start_time) ?? s.start_time }))
    .map(s => s.id));
  return rows.filter(r => open.has(r.session_id)).length;
}

const boxOf = (s: CampSession, live: CampSessionLive | undefined, now: string): CampSessionBox => ({
  id: s.id,
  left: Math.max(0, s.spots - (live?.held ?? 0)),
  waiting: (live?.waiting ?? 0) > 0,
  cancelled: !!live?.cancelledAt,
  closed: !!live?.cancelledAt || now >= sessionStartsAt(s),
});

/**
 * A camp's public box (drawing tab 3): each session's live spots, and whether the camp takes a sign-up now. `none`: the page
 * shows no box (the hold, Club staff, cancelled, sign-ups off).
 */
export type { CampBox };

export async function readCampBox(event: ClubEvent, now = new Date().toISOString()): Promise<CampBox> {
  if (!campsOpen() || !isCampKind(event.kind) || !event.camp || event.shownTo !== 'everyone' || event.cancelledAt || !event.signup.on) return { kind: 'none' };
  const live = await readCampSessionLive(event.id);
  const sessions = Object.fromEntries(event.camp.sessions.map(s => [s.id, boxOf(s, live.get(s.id), now)]));
  const open = Object.values(sessions).filter(b => !b.closed);
  const closed = now >= signupClosesAt(event) || open.length === 0;
  return {
    kind: closed ? 'closed' : 'open', byDay: event.signup.closesOn, auto: event.camp.settings.autoAccept, sessions,
    allFull: open.length > 0 && open.every(b => b.waiting || b.left <= 0),
  };
}

/** The camp form's questions as the family meets them (the event's own form; none before it exists). */
export async function readCampSignupForm(eventId: string): Promise<SignupFormView> {
  const formId = await eventFormId(eventId);
  return formId ? signupFormView(formId) : emptySignupFormView();
}

// ─── Every email about a camp sign-up ──────────────────────────────────────────────────────────────────────────────

export type MailSignup = { id: string; ref: string; contactEmail: string; linkVersion: number };
type CampMailKey = 'club_camp_signup' | 'club_camp_accepted' | 'club_camp_declined' | 'club_camp_offer' | 'club_camp_offer_lapsed'
  | 'club_camp_session_moved' | 'club_camp_session_cancelled' | 'club_camp_session_back_on' | 'club_camp_cancelled' | 'club_camp_back_on'
  | 'club_camp_signup_link';

/** The camp page's own address word ("summer-skills-camp-2027"), or null when it has none (then no link can be built). */
async function eventSlugOf(orgId: string, eventId: string): Promise<string | null> {
  const path = (await readEventPagePaths(orgId, [eventId])).get(eventId);
  return path ? path.replace(/^\/events\//, '') : null;
}

type Face = Awaited<ReturnType<typeof systemMailFace>>;
/** One camp email: whose, and its words. */
type CampMail = { to: MailSignup; subject: string; heading: string; body: string; more?: string[] };
/** What every email of one camp shares, read once: its club, its address and the club's band. */
type CampMailFrom = { org: Org; slug: string | null; face: Face };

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
async function sendCampMail(org: Org, event: Pick<ClubEvent, 'id' | 'name'>, key: CampMailKey, m: CampMail, known?: CampMailFrom): Promise<boolean> {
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
async function sendCampBatch(c: CampMailFrom, kind: CampMailKey & UnloggedEmailKind, mails: readonly CampMail[]): Promise<boolean[]> {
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
/** The confirmation of a family's press (lib/club-camp-signup-place.ts): "This is your copy of your sign-up. Keep it." */
export async function sendCampConfirmation(org: Org, event: Pick<ClubEvent, 'id' | 'name'>, s: MailSignup): Promise<boolean> {
  if (!campsOpen()) return false;
  return sendCampMail(org, event, 'club_camp_signup', {
    to: s, subject: W.email.confirm.subject(event.name), heading: W.email.confirm.heading,
    body: W.email.confirm.body, more: [W.email.confirm.after(org.name)],
  });
}

/**
 * "Send the link again", and "+ Add a sign-up" with "Email the family their sign-up link" (the club's presses): the Your sign-up
 * link to the sign-up's email, naming no child. Null when the sign-up isn't this camp's; false when it didn't go.
 */
export async function sendCampLinkAgain(org: Org, event: Pick<ClubEvent, 'id' | 'name'>, signupId: string): Promise<boolean | null> {
  if (!campsOpen()) return null;
  const { data, error } = await supabaseAdmin.from('club_camp_signups').select('id, event_id, org_id, ref, contact_email, link_version')
    .eq('id', signupId).eq('org_id', org.id).maybeSingle();
  if (error) throw error;
  const s = data as { id: string; event_id: string; ref: string; contact_email: string; link_version: number } | null;
  if (!s || s.event_id !== event.id) return null;
  return sendCampMail(org, event, 'club_camp_signup_link', {
    to: { id: s.id, ref: s.ref, contactEmail: s.contact_email, linkVersion: s.link_version },
    subject: W.email.sendAgain.subject(event.name), heading: W.email.sendAgain.subject(event.name), body: W.email.sendAgain.body,
  });
}

/** A row as an email about it needs it: its session and camp, and its sign-up's address. */
type MailRow = {
  id: string; org_id: string; event_id: string; session_id: string; state: CampChildState; offer_until: string | null; ended_at: string | null;
  signup: { id: string; ref: string; contact_email: string; link_version: number } | null;
};
const MAIL_ROW = 'id, org_id, event_id, session_id, state, offer_until, ended_at, signup:club_camp_signups(id, ref, contact_email, link_version)';

async function readMailRows(ids: readonly string[]): Promise<MailRow[]> {
  return fetchAllIn<MailRow>([...new Set(ids)], (chunk, a, b) => supabaseAdmin
    .from('club_camp_child_sessions').select(MAIL_ROW).in('id', chunk).order('id').range(a, b));
}

type CampOf = CampMailFrom & {
  event: { id: string; name: string; location: string | null; endsOn: string }; sessions: Map<string, CampSession>;
  /** The sessions no offer is emailed for: cancelled ones, or all of them when the camp is. */
  off: Set<string>;
};

/** The camps the rows belong to, read once each through the events' own door (the club, the camp's name, place, last day
 *  and sessions, its address). */
async function readCampsOf(rows: readonly MailRow[]): Promise<Map<string, CampOf>> {
  const out = new Map<string, CampOf>();
  for (const eventId of new Set(rows.map(r => r.event_id))) {
    const orgId = rows.find(r => r.event_id === eventId)!.org_id;
    const [club, event, slug, live] = await Promise.all([
      readClubEmailOrg(orgId), readClubEvent(orgId, eventId), eventSlugOf(orgId, eventId), readCampSessionLive(eventId),
    ]);
    if (!club || !event?.camp) continue;
    out.set(eventId, {
      org: { id: orgId, name: club.name, slug: club.slug },
      event: { id: event.id, name: event.name, location: event.location || null, endsOn: event.endsOn },
      slug,
      face: await systemMailFace(club),
      sessions: new Map(event.camp.sessions.map(s => [s.id, s])),
      off: new Set(event.camp.sessions.filter(s => event.cancelledAt || live.get(s.id)?.cancelledAt).map(s => s.id)),
    });
  }
  return out;
}

const mailSignup = (r: MailRow): MailSignup | null =>
  r.signup ? { id: r.signup.id, ref: r.signup.ref, contactEmail: r.signup.contact_email, linkVersion: r.signup.link_version } : null;

/**
 * An offer's and a lapse's email, once each. The claim (the column, only while the row is still in that state) makes a second
 * caller send nothing; whatever didn't go gets its claim back, and the six-hourly job tries it again.
 */
async function sendClaimedCampMail(ids: readonly string[], claim: { column: 'offer_emailed_at' | 'lapse_emailed_at'; state: 'offered' | 'lapsed' },
  kind: CampMailKey & UnloggedEmailKind, words: (r: MailRow, s: CampSession, c: CampOf) => Omit<CampMail, 'to'> | null): Promise<number> {
  if (ids.length === 0) return 0;
  const claimed: MailRow[] = [];
  for (const chunk of chunked([...new Set(ids)])) {
    let q = supabaseAdmin.from('club_camp_child_sessions').update({ [claim.column]: new Date().toISOString() })
      .in('id', chunk).eq('state', claim.state).is(claim.column, null);
    // A club's Take the offer back lapses a row too, and sends no email.
    if (claim.state === 'lapsed') q = q.eq('ended_by', 'lapse');
    const { data, error } = await q.select(MAIL_ROW);
    if (error) console.error(`[camp-signup] ${kind} could not be claimed (the job retries):`, error.message);
    claimed.push(...((data ?? []) as unknown as MailRow[]));
  }
  const went = new Set<string>();
  try {
    for (const [eventId, c] of await readCampsOf(claimed)) {
      const mails = claimed.filter(r => r.event_id === eventId).flatMap(r => {
        const s = c.sessions.get(r.session_id);
        const to = mailSignup(r);
        const w = s ? words(r, s, c) : null;
        return to && w ? [{ row: r.id, mail: { to, ...w } }] : [];
      });
      const ok = await sendCampBatch(c, kind, mails.map(m => m.mail));
      mails.forEach((m, i) => { if (ok[i]) went.add(m.row); });
    }
  } catch (e) {
    console.error(`[camp-signup] ${kind} did not send:`, e instanceof Error ? e.message : String(e));
  }
  for (const chunk of chunked(claimed.filter(r => !went.has(r.id)).map(r => r.id))) {
    await supabaseAdmin.from('club_camp_child_sessions').update({ [claim.column]: null }).in('id', chunk).eq('state', claim.state);
  }
  return went.size;
}

/** The offer emails (C9, C22): one per offered row, once. */
export async function sendCampOffers(ids: readonly string[]): Promise<number> {
  if (!campsOpen()) return 0;
  return sendClaimedCampMail(ids, { column: 'offer_emailed_at', state: 'offered' }, 'club_camp_offer', (r, s, c) => {
    if (!r.offer_until || c.off.has(r.session_id)) return null;
    const subject = W.email.offer.subject(s.name, c.event.name);
    return {
      subject, heading: subject, body: W.email.offer.body(s.name, sessionDaysLine(s), c.event.location ?? ''),
      more: [W.email.offer.keep(day(offerLastDay(r.offer_until))), W.email.offer.giveUp],
    };
  });
}

/** The offers a press made (the database names them). Never throws: a change that saved is never refused because an email
 *  didn't go, and the job retries it. */
export async function sendCampOffersQuietly(ids: readonly string[]): Promise<void> {
  if (!campsOpen()) return;
  try { await sendCampOffers(ids); } catch (e) {
    console.error('[camp-signup] an offer did not send (the job retries):', e instanceof Error ? e.message : String(e));
  }
}

/** After a camp's save or its "Put it back": the spots the switch offers now, and (put back) the offers that waited, renewed.
 *  Returns the offered rows, for the caller to email. */
export async function openCampOffers(orgId: string, eventId: string, renew: boolean): Promise<string[]> {
  if (!campsOpen()) return [];
  const { data, error } = await supabaseAdmin.rpc('club_camp_offer_open', { p_org: orgId, p_event: eventId, p_renew: renew });
  if (error) throw error;
  return (data as { offered?: string[] } | null)?.offered ?? [];
}

/** The lapse emails (C22): an offer the family didn't keep by its last day, once each. A club's Take the offer back sends none. */
const sendCampLapses = (ids: readonly string[]): Promise<number> =>
  sendClaimedCampMail(ids, { column: 'lapse_emailed_at', state: 'lapsed' }, 'club_camp_offer_lapsed', (r, s, c) => {
    // A row the job lapsed keeps its offer's last moment (mig 666), so this is the day the offer email said: the drawn
    // "wasn't kept by Sun, Jun 6".
    if (!r.offer_until) return null;
    const by = day(offerLastDay(r.offer_until));
    const subject = W.email.lapsed.subject(s.name, c.event.name);
    return { subject, heading: subject, body: W.email.lapsed.body(s.name, by), more: [W.email.lapsed.again] };
  });
/** Accepted or declined, by the club's hand (C8): one email to the family, naming the session, never the child. */
export async function sendCampDecision(rowId: string, kind: 'accepted' | 'declined'): Promise<boolean> {
  if (!campsOpen()) return false;
  const [r] = await readMailRows([rowId]);
  if (!r) return false;
  const c = (await readCampsOf([r])).get(r.event_id);
  const s = c?.sessions.get(r.session_id);
  const to = mailSignup(r);
  if (!c || !s || !to) return false;
  try {
    return kind === 'accepted'
      ? await sendCampMail(c.org, c.event, 'club_camp_accepted', {
        to, subject: W.email.accepted.subject(s.name, c.event.name), heading: W.email.accepted.subject(s.name, c.event.name),
        body: W.email.accepted.body(s.name, c.event.name, sessionDaysLine(s)), more: [W.email.accepted.after],
      }, c)
      : await sendCampMail(c.org, c.event, 'club_camp_declined', {
        to, subject: W.email.declined.subject(c.event.name), heading: W.email.declined.subject(c.event.name),
        body: W.email.declined.body(c.org.name, s.name),
      }, c);  } catch (e) {
    console.error('[camp-signup] a decision email did not send:', e instanceof Error ? e.message : String(e));
    return false;
  }
}

// ─── Your sign-up ──────────────────────────────────────────────────────────────────────────────────────────────────

export type { MyCampChild, MyCampSession, MyCampSignup };

/**
 * A family's own camp sign-up, by its link (C16). First names only, ever (the event's ruling 5): no last name, no year, no
 * answer leaves the server on the family's page. The link opens until 30 days after the camp; anything it can't open reads
 * "This link no longer works", the same for every reason.
 */
export async function openCampSignup(token: string, at: { orgId: string; event: ClubEvent }, today = tournamentToday()):
  Promise<{ ok: true; signup: MyCampSignup } | { ok: false }> {
  if (!campsOpen() || !at.event.camp) return { ok: false };
  const secret = payLinkSecret();
  const read = secret ? readCampSignupToken(token, secret) : null;
  if (!read || !signupLinkWorks(at.event, today)) return { ok: false };
  const { data, error } = await supabaseAdmin.from('club_camp_signups')
    .select('id, org_id, event_id, ref, link_version').eq('id', read.signupId).maybeSingle();
  if (error) throw error;
  const row = data as { id: string; org_id: string; event_id: string; ref: string; link_version: number } | null;
  if (!row || row.org_id !== at.orgId || row.event_id !== at.event.id || row.link_version !== read.version) return { ok: false };
  const [children, rows, live] = await Promise.all([
    fetchAll<{ id: string; position: number; first_name: string; answers_cleared_at: string | null }>((a, b) => supabaseAdmin
      .from('club_camp_children').select('id, position, first_name, answers_cleared_at').eq('signup_id', row.id).order('position').range(a, b)),
    fetchAll<{ id: string; child_id: string; session_id: string; state: CampChildState; waitlist_position: number | null; offer_until: string | null; ended_by: MyCampSession['endedBy'] }>((a, b) => supabaseAdmin
      .from('club_camp_child_sessions').select('id, child_id, session_id, state, waitlist_position, offer_until, ended_by').eq('signup_id', row.id).order('id').range(a, b)),
    readCampSessionLive(at.event.id),
  ]);
  const now = new Date().toISOString();
  const order = new Map(sortSessions(at.event.camp.sessions).map((s, i) => [s.id, i]));
  const sessionOf = new Map(at.event.camp.sessions.map(s => [s.id, s]));
  return {
    ok: true,
    signup: {
      id: row.id, version: row.link_version, ref: row.ref,
      children: children.map(c => ({
        id: c.id, position: c.position, firstName: c.first_name, withdrawn: !!c.answers_cleared_at,
        sessions: rows.filter(r => r.child_id === c.id && sessionOf.has(r.session_id))
          .sort((a, b) => (order.get(a.session_id) ?? 0) - (order.get(b.session_id) ?? 0))
          .map(r => {
            const s = sessionOf.get(r.session_id)!;
            return {
              row: r.id, sessionId: s.id, name: s.name, when: sessionDaysLine(s),
              state: r.state, waitlistPosition: r.waitlist_position, offerUntil: r.offer_until, endedBy: r.ended_by,
              stateWords: familyStateWords({ state: r.state, waitlistPosition: r.waitlist_position, offerUntil: r.offer_until }),
              // A cancelled camp shows every session cancelled: no door on the page acts on it.
            cancelled: !!at.event.cancelledAt || !!live.get(s.id)?.cancelledAt, started: now >= sessionStartsAt(s),
            };
          }),
      })),
    },
  };
}

export type CampActResult = { ok: true } | { ok: false; status: number; error: string };

/**
 * The family's doors on Your sign-up (C9, C11, C22), each taking effect at once: Keep the spot · Give up the spot · Take {child}
 * off {session} · Join the waitlist again · Withdraw {child} from the camp. A spot freed by any of them is offered to the next
 * child (the database's rule), and that family is emailed now.
 */
export async function campFamilyAct(org: Org, event: ClubEvent, mine: MyCampSignup, body: { action?: unknown; row?: unknown; child?: unknown }): Promise<CampActResult> {
  if (!campsOpen()) return { ok: false, status: 404, error: 'Not found' };
  const action = body.action;
  let offered: string[] = [];
  if (action === 'withdraw') {
    const child = mine.children.find(c => c.id === body.child);
    if (!child || child.withdrawn) return { ok: false, status: 409, error: W.mine.changed };
    const { data, error } = await supabaseAdmin.rpc('club_camp_withdraw', { p_org: org.id, p_signup: mine.id, p_version: mine.version, p_child: child.id });
    if (error) return actRefusal(error, event);
    offered = ((data as { offered?: string[] } | null)?.offered) ?? [];
  } else if (action === 'keep' || action === 'give_up' || action === 'off' || action === 'rejoin') {
    const row = mine.children.flatMap(c => c.sessions).find(s => s.row === body.row);
    if (!row) return { ok: false, status: 409, error: W.mine.changed };
    if (row.cancelled || row.started) return { ok: false, status: 409, error: W.mine.changed };
    const { data, error } = await supabaseAdmin.rpc('club_camp_family_act', { p_org: org.id, p_signup: mine.id, p_version: mine.version, p_row: row.row, p_act: action });
    if (error) return actRefusal(error, event);
    offered = ((data as { offered?: string[] } | null)?.offered) ?? [];
  } else {
    return { ok: false, status: 400, error: 'Unknown action' };
  }
  await sendCampOffersQuietly(offered);
  return { ok: true };
}

function actRefusal(error: { code?: string; details?: string }, event: ClubEvent): CampActResult {
  if (error.code === 'ES003') return { ok: false, status: 410, error: W.mine.noLonger };
  if (error.code === 'ES092') return { ok: false, status: 409, error: W.mine.changed };
  if (error.code === 'ES091') {
    const s = event.camp?.sessions.find(x => x.id === error.details);
    return { ok: false, status: 409, error: W.check.sessionClosed(s?.name ?? '') };
  }
  throw error;
}

// ─── The clocks (the six-hourly job) ───────────────────────────────────────────────────────────────────────────────

/**
 * C22: every offer past the end of its last day lapses (the database moves it and offers the next child), then the lapse and
 * offer emails go. Also sends any offer whose email hasn't gone yet (a send that failed, or one the club's press couldn't
 * finish), so no family is offered a spot it never hears about.
 */
export async function runCampOfferLapse(): Promise<{ lapsed: number; offered: number; emailed: number }> {
  if (!campsOpen()) return { lapsed: 0, offered: 0, emailed: 0 };
  const { data, error } = await supabaseAdmin.rpc('club_camp_offers_lapse');
  if (error) throw error;
  const out = (data ?? {}) as { lapsed?: string[]; offered?: string[] };
  const lapsed = out.lapsed ?? [];
  const [unsent, unsentLapses] = await Promise.all([
    fetchAll<{ id: string }>((a, b) => supabaseAdmin.from('club_camp_child_sessions').select('id')
      .eq('state', 'offered').is('offer_emailed_at', null).order('id').range(a, b)),
    fetchAll<{ id: string }>((a, b) => supabaseAdmin.from('club_camp_child_sessions').select('id')
      .eq('state', 'lapsed').eq('ended_by', 'lapse').is('lapse_emailed_at', null).order('id').range(a, b)),
  ]);
  const emailed = (await sendCampLapses([...lapsed, ...unsentLapses.map(r => r.id)]))
    + (await sendCampOffers([...(out.offered ?? []), ...unsent.map(r => r.id)]));
  return { lapsed: lapsed.length, offered: (out.offered ?? []).length, emailed };
}

/** C13's clean-up: the whole sign-up 90 days after the camp, a decline 30 days after it, a child never placed 30 days after. */
export async function runCampSweep(): Promise<number> {
  if (!campsOpen()) return 0;
  const { data, error } = await supabaseAdmin.rpc('club_camp_sweep');
  if (error) throw error;
  return Number(data) || 0;
}

/** Needs attention (C8): children waiting for the club's review, across the club's camps not yet over. */
export async function countCampToReview(orgId: string, today = tournamentToday()): Promise<number> {
  if (!campsOpen()) return 0;
  // One child in one session is one row to review (the Sign-ups list's To review count reads the same rows).
  const { count, error } = await supabaseAdmin.from('club_camp_child_sessions')
    .select('id, camp:club_events!inner(ends_on, cancelled_at)', { count: 'exact', head: true })
    .eq('org_id', orgId).eq('state', 'review').gte('camp.ends_on', today).is('camp.cancelled_at', null);
  if (error) throw error;
  return count ?? 0;
}


// ─── Notices: a session moved, cancelled or put back; the whole camp cancelled or put back ─────────────────────────

/**
 * "Move or cancel a session, with family messages" (Session 3): one email to each sign-up with a child still in the session
 * (to review, accepted, offered or waiting), naming the session and the camp, never the child. Only while the camp hasn't
 * ended (the event's rule: an ended event emails no one). Awaited, in one batch.
 */
export async function sendCampSessionNotices(orgId: string, eventId: string, sessionIds: readonly string[], kind: 'moved' | 'cancelled' | 'back_on'):
  Promise<{ sent: number; failed: number }> {
  const none = { sent: 0, failed: 0 };
  if (!campsOpen() || sessionIds.length === 0) return none;
  const rows = await fetchAllIn<MailRow>([...sessionIds], (chunk, a, b) => supabaseAdmin.from('club_camp_child_sessions').select(MAIL_ROW)
    .eq('event_id', eventId).in('session_id', chunk).in('state', [...CAMP_LIVE]).order('id').range(a, b));
  if (rows.length === 0) return none;
  const c = (await readCampsOf(rows)).get(eventId);
  if (!c) return none;
  if (tournamentToday() > c.event.endsOn) return none;
  const seen = new Set<string>();
  const mails: CampMail[] = [];
  for (const r of rows) {
    const to = mailSignup(r);
    const s = c.sessions.get(r.session_id);
    if (!to || !s || seen.has(`${to.id}:${s.id}`)) continue;
    seen.add(`${to.id}:${s.id}`);
    const when = sessionDaysLine(s);
    const E = W.email;
    const w = kind === 'moved'
      ? { subject: E.moved.subject(s.name, c.event.name), body: E.moved.body(c.org.name, s.name, c.event.name, when), more: [E.moved.after] }
      : kind === 'cancelled'
        ? { subject: E.cancelled.subject(s.name, c.event.name), body: E.cancelled.body(c.org.name, s.name, c.event.name, when) }
        : { subject: E.backOn.subject(s.name, c.event.name), body: E.backOn.body(c.org.name, s.name, c.event.name, when) };
    mails.push({ to, heading: w.subject, ...w });
  }
  return tallySent(await sendCampBatch(c, `club_camp_session_${kind}`, mails));
}

const tallySent = (went: readonly boolean[]) => {
  const sent = went.filter(Boolean).length;
  return { sent, failed: went.length - sent };
};
/** The whole camp cancelled or put back (the event window's Cancel): one email to each sign-up with a child still in it. */
export async function sendCampNotices(orgId: string, eventId: string, kind: 'cancelled' | 'back_on', whenLine: string): Promise<{ sent: number; failed: number }> {
  const none = { sent: 0, failed: 0 };
  if (!campsOpen()) return none;
  const rows = await fetchAll<MailRow>((a, b) => supabaseAdmin.from('club_camp_child_sessions').select(MAIL_ROW)
    .eq('event_id', eventId).in('state', [...CAMP_LIVE]).order('id').range(a, b));
  if (rows.length === 0) return none;
  const c = (await readCampsOf(rows)).get(eventId);
  if (!c) return none;
  if (tournamentToday() > c.event.endsOn) return none;
  const E = kind === 'cancelled' ? W.email.campCancelled : W.email.campBackOn;
  const seen = new Set<string>();
  const mails: CampMail[] = [];
  for (const r of rows) {
    const to = mailSignup(r);
    if (!to || seen.has(to.id)) continue;
    seen.add(to.id);
    mails.push({ to, subject: E.subject(c.event.name), heading: E.subject(c.event.name), body: E.body(c.org.name, c.event.name, whenLine) });
  }
  return tallySent(await sendCampBatch(c, `club_camp_${kind}`, mails));
}
/**
 * Cancel one session, or put it back (C3; the camp page's "Cancel this session" / "Put it back"). Cancelled, it takes no
 * sign-up and offers nothing; its children keep their rows (put back, they are as they were, and a spot freed meanwhile is
 * offered under the switch). The families in it are emailed.
 */
export async function cancelCampSession(orgId: string, eventId: string, sessionId: string, cancel: boolean): Promise<{ ok: true; notices: { sent: number; failed: number } } | { ok: false }> {
  if (!campsOpen()) return { ok: false };
  const { data: s } = await supabaseAdmin.from('club_event_sessions').select('id, event_id').eq('id', sessionId).eq('org_id', orgId).maybeSingle();
  if (!s || s.event_id !== eventId) return { ok: false };
  const { data, error } = await supabaseAdmin.rpc('club_camp_session_cancel', { p_org: orgId, p_session: sessionId, p_cancel: cancel });
  if (error) throw error;
  const out = data as { ok: boolean; changed?: boolean; offered?: string[] };
  if (!out.ok) return { ok: false };
  // A second press (two staff, a stale page) changes nothing and tells no family twice.
  const notices = out.changed
    ? await sendCampSessionNotices(orgId, eventId, [sessionId], cancel ? 'cancelled' : 'back_on')
    : { sent: 0, failed: 0 };
  await sendCampOffersQuietly(out.offered ?? []);
  return { ok: true, notices };
}
