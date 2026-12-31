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
import { inBatches } from './in-batches';
import { money } from './club-event-price';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import type { UnloggedEmailKind } from './email-kinds';
import { readEventCardClub } from './club-event-card-server';
import { leaveCampPage, readCampDue, readCampMoney } from './club-camp-money-server';
import { CAMP_MONEY_WORDS as MW, campChangeMoneyLine } from './club-camp-money-words';
import { eventSlugOf, sendCampBatch, sendCampMail, type CampMail, type CampMailFrom, type CampMailKey, type MailSignup } from './club-camp-mail';
import { emptySignupFormView, eventFormId, signupFormView } from './club-form-server';
import type { SignupFormView } from './club-form-signup';
import { signupByDay, signupClosesAt, signupLinkWorks } from './club-event-signup';
import { payLinkSecret, readCampSignupToken } from './club-camp-link';
import { campIsPriced, isCampKind, sessionStarted, sortSessions, sessionDaysLine, type CampSession } from './club-event-camp';
import {
  CAMP_HOLDING, CAMP_LIVE, CAMP_SIGNUP_WORDS as W, familyStateWords, offerLastDay,
  type CampBox, type CampChildState, type MyCampChild, type MyCampSession, type MyCampSignup, type CampSessionBox,
} from './club-camp-signup';
import { campsOpen } from './camps-open';
import { cancelledRefundLines, markCampRefundsTold, openCancelledCampRefunds, sendCampRefunds } from './club-camp-refund-server';
import { campTaxed, readCampPriceFacts } from './club-camp-terms-server';
import { readClubEvent } from './club-events-server';
import type { ClubEvent } from './club-events';
import { formatShortWeekdayDate, tournamentToday } from './timezone';

type Org = { id: string; name: string; slug: string };

const day = (d: string) => formatShortWeekdayDate(d);

// ─── The sessions, counted now ─────────────────────────────────────────────────────────────────────────────────────

/** A session's live counts, which the event read doesn't carry (it does say `cancelled`). */
export type CampSessionLive = { held: number; waiting: number };

/** Each session's counts from its children's rows: who holds a spot (review, accepted, offered) and who waits. A session no child
 *  is in has no entry. */
export function tallyCampSessions(rows: readonly { session_id: string; state: CampChildState }[]): Map<string, CampSessionLive> {
  const out = new Map<string, CampSessionLive>();
  for (const r of rows) {
    const s = out.get(r.session_id) ?? { held: 0, waiting: 0 };
    out.set(r.session_id, s);
    if (r.state === 'waitlist') s.waiting += 1;
    else if (CAMP_HOLDING.includes(r.state)) s.held += 1;
  }
  return out;
}

/** Every session of a camp, counted at this request. */
export async function readCampSessionLive(eventId: string): Promise<Map<string, CampSessionLive>> {
  return tallyCampSessions(await fetchAll<{ session_id: string; state: CampChildState }>((a, b) => supabaseAdmin
    .from('club_camp_child_sessions').select('session_id, state').eq('event_id', eventId)
    .in('state', [...CAMP_LIVE]).order('id').range(a, b)));
}

/**
 * THE CLUB'S WAITING CAMP SIGN-UPS, the one count (the sidebar's Events row, the Sign-ups tab, This morning and Today): children
 * waiting for the club's review, a child in one session each. The screens' `campWaitingCount` counts the same: a session that has
 * started still counts until the camp ends (owner 2026-12-25: its child can still be approved or declined); a cancelled session or
 * camp doesn't, there is nothing to press. No person's information is read. Throws on a read error.
 */
export async function countCampToReview(orgId: string, today = tournamentToday()): Promise<number> {
  if (!campsOpen()) return 0;
  const { count, error } = await supabaseAdmin.from('club_camp_child_sessions')
    .select('id, camp:club_events!inner(ends_on, cancelled_at), session:club_event_sessions!inner(cancelled_at)', { count: 'exact', head: true })
    .eq('org_id', orgId).eq('state', 'review').gte('camp.ends_on', today).is('camp.cancelled_at', null).is('session.cancelled_at', null);
  if (error) throw error;
  return count ?? 0;
}

const boxOf = (s: CampSession, live: CampSessionLive | undefined, now: string): CampSessionBox => ({
  id: s.id,
  left: Math.max(0, s.spots - (live?.held ?? 0)),
  waiting: (live?.waiting ?? 0) > 0,
  cancelled: !!s.cancelled,
  closed: !!s.cancelled || sessionStarted(s, now),
});

/**
 * A camp's public box (drawing tab 3): each session's live spots, and whether the camp takes a sign-up now. `none`: the page
 * shows no box (the hold, Club staff, cancelled, sign-ups off).
 */
export type { CampBox };

export async function readCampBox(orgId: string, event: ClubEvent, now = new Date().toISOString()): Promise<CampBox> {
  if (!campsOpen() || !isCampKind(event.kind) || !event.camp || event.shownTo !== 'everyone' || event.cancelledAt || !event.signup.on) return { kind: 'none' };
  // The card's fee line is only for a priced camp: a free one never reads the club's card settings.
  const [live, price, card] = await Promise.all([readCampSessionLive(event.id), readCampPriceFacts(orgId, event),
    campIsPriced(event.camp.sessions) ? readEventCardClub(orgId) : null]);
  const sessions = Object.fromEntries(event.camp.sessions.map(s => [s.id, boxOf(s, live.get(s.id), now)]));
  const open = Object.values(sessions).filter(b => !b.closed);
  // Session 4: a priced camp whose terms can't be kept yet takes no family (the club's own page says why).
  const closed = now >= signupClosesAt(event) || open.length === 0 || !!price?.shut;
  return {
    kind: closed ? 'closed' : 'open', byDay: event.signup.closesOn && signupByDay(event), auto: event.camp.settings.autoAccept, sessions,
    allFull: open.length > 0 && open.every(b => b.waiting || b.left <= 0), taxed: campTaxed(event, price),
    money: price ? { address: price.address, feeOnline: card?.kind === 'card' && card.ready && card.feePayer === 'family' } : null,
  };
}

/** The camp form's questions as the family meets them (the event's own form; none before it exists). */
export async function readCampSignupForm(eventId: string): Promise<SignupFormView> {
  const formId = await eventFormId(eventId);
  return formId ? signupFormView(formId) : emptySignupFormView();
}

// ─── Every email about a camp sign-up (the sender: lib/club-camp-mail.ts) ───────────────────────────────────────────

export type { MailSignup };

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
  id: string; org_id: string; event_id: string; session_id: string; state: CampChildState; offer_until: string | null; ended_at: string | null; waitlist_position: number | null; price_cents: number | null;
  signup: { id: string; ref: string; contact_email: string; link_version: number } | null;
};
const MAIL_ROW = 'id, org_id, event_id, session_id, state, offer_until, ended_at, waitlist_position, price_cents, signup:club_camp_signups(id, ref, contact_email, link_version)';

async function readMailRows(ids: readonly string[]): Promise<MailRow[]> {
  return fetchAllIn<MailRow>([...new Set(ids)], (chunk, a, b) => supabaseAdmin
    .from('club_camp_child_sessions').select(MAIL_ROW).in('id', chunk).order('id').range(a, b));
}

type CampOf = CampMailFrom & {
  event: { id: string; name: string; location: string | null; endsOn: string }; sessions: Map<string, CampSession>;
  /** The sessions no offer is emailed for: cancelled ones, or all of them when the camp is. */
  off: Set<string>;
  /** Session 4: the club takes online payments now, so paying keeps a priced spot. */
  online: boolean;
  restDueOn: string | null;
};

/** The camps the rows belong to, read once each through the events' own door (the club, the camp's name, place, last day
 *  and sessions, its address). */
async function readCampsOf(rows: readonly MailRow[]): Promise<Map<string, CampOf>> {
  const out = new Map<string, CampOf>();
  for (const eventId of new Set(rows.map(r => r.event_id))) {
    const orgId = rows.find(r => r.event_id === eventId)!.org_id;
    const [club, event, slug, card] = await Promise.all([
      readClubEmailOrg(orgId), readClubEvent(orgId, eventId), eventSlugOf(orgId, eventId), readEventCardClub(orgId),
    ]);
    if (!club || !event?.camp) continue;
    out.set(eventId, {
      org: { id: orgId, name: club.name, slug: club.slug },
      event: { id: event.id, name: event.name, location: event.location || null, endsOn: event.endsOn },
      slug,
      face: await systemMailFace(club),
      sessions: new Map(event.camp.sessions.map(s => [s.id, s])),
      online: card.kind === 'card' && card.ready, restDueOn: event.camp.settings.restDueOn,
      off: new Set(event.camp.sessions.filter(s => event.cancelledAt || s.cancelled).map(s => s.id)),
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
  kind: CampMailKey & UnloggedEmailKind, words: (r: MailRow, s: CampSession, c: CampOf) => Omit<CampMail, 'to'> | null | Promise<Omit<CampMail, 'to'> | null>): Promise<number> {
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
      const mails: { row: string; mail: CampMail }[] = [];
      await inBatches(claimed.filter(r => r.event_id === eventId), 5, async r => {
        const s = c.sessions.get(r.session_id);
        const to = mailSignup(r);
        const w = s ? await words(r, s, c) : null;
        if (to && w) mails.push({ row: r.id, mail: { to, ...w } });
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
  // One read of what a sign-up owes, however many of its children are offered in this batch (a cancel can offer many).
  const dueOf = new Map<string, ReturnType<typeof readCampDue>>();
  const dueFor = (signupId: string) => { if (!dueOf.has(signupId)) dueOf.set(signupId, readCampDue(signupId)); return dueOf.get(signupId)!; };
  return sendClaimedCampMail(ids, { column: 'offer_emailed_at', state: 'offered' }, 'club_camp_offer', async (r, s, c) => {
    if (!r.offer_until || c.off.has(r.session_id)) return null;
    const subject = W.email.offer.subject(s.name, c.event.name);
    // A session with a price: what keeping it costs, as this family was quoted it (the deposit only while the rest isn't due yet).
    const O = W.email.offer, by = day(offerLastDay(r.offer_until));
    const due = r.signup && (s.priceCents ?? 0) > 0 ? (await dueFor(r.signup.id)).find(d => d.row === r.id && d.owedCents > 0) : undefined;
    const cost = !due ? [O.keep(by)]
      : c.online ? [O.kept(by), O.keepOnline(s.name, money(due.owedCents), due.dueCents < due.owedCents ? money(due.dueCents) : null, by, c.restDueOn ? day(c.restDueOn) : null)]
        : [O.kept(by), O.keepDirect(c.org.name, money(due.owedCents))];
    return { subject, heading: subject, body: O.body(s.name, sessionDaysLine(s), c.event.location ?? ''), more: [...cost, O.giveUp] };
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
/** One row with all an email about it needs. Null: the row, its camp or its address isn't there. */
async function readOneMail(rowId: string): Promise<{ r: MailRow; c: CampOf; s: CampSession; to: MailSignup } | null> {
  const [r] = await readMailRows([rowId]);
  const c = r && (await readCampsOf([r])).get(r.event_id);
  const s = c?.sessions.get(r.session_id);
  const to = r && mailSignup(r);
  return r && c && s && to ? { r, c, s, to } : null;
}

/** Accepted, declined, or taken off a started session with nothing paid, by the club's hand (C8; owner 2026-12-30): one email to the
 *  family, naming the session, never the child. */
export async function sendCampDecision(rowId: string, kind: 'accepted' | 'declined' | 'taken_off'): Promise<boolean> {
  if (!campsOpen()) return false;
  const mail = await readOneMail(rowId);
  if (!mail) return false;
  const { c, s, to } = mail;
  try {
    const due = kind === 'accepted' && (s.priceCents ?? 0) > 0 ? (await readCampDue(to.id)).find(d => d.row === rowId) : undefined;
    const owes = due && MW.email.owes(s.name, due.owedCents, due.dueCents, c.restDueOn);
    const off = kind === 'taken_off';
    return kind === 'accepted'
      ? await sendCampMail(c.org, c.event, 'club_camp_accepted', {
        to, subject: W.email.accepted.subject(s.name, c.event.name), heading: W.email.accepted.subject(s.name, c.event.name),
        body: W.email.accepted.body(s.name, c.event.name, sessionDaysLine(s)), more: [...(sessionStarted(s) ? [W.email.accepted.started(s.name, c.org.name, !!due)] : []), owes ?? W.email.accepted.after],
      }, c)
      : await sendCampMail(c.org, c.event, off ? 'club_camp_taken_off' : 'club_camp_declined', {
        to, subject: W.email.declined.subject(c.event.name), heading: W.email.declined.subject(c.event.name),
        body: (off ? W.email.takenOff : W.email.declined.body)(c.org.name, s.name),
      }, c);
  } catch (e) {
    console.error('[camp-signup] a decision email did not send:', e instanceof Error ? e.message : String(e));
    return false;
  }
}

/** The whole sign-up declined by the club, with "Email the family" ticked (owner 2026-12-30): one email, naming no child and giving no
 *  reason. Read AFTER the press: `part` when anything on the sign-up is still in play. `fee`: a fee ended with it. False: it didn't go. */
export async function sendCampDeclinedAll(org: Org, event: Pick<ClubEvent, 'id' | 'name'>, signupId: string, fee: boolean): Promise<boolean> {
  if (!campsOpen()) return false;
  try {
    const [signup, live] = await Promise.all([
      supabaseAdmin.from('club_camp_signups').select('id, ref, contact_email, link_version').eq('id', signupId).eq('org_id', org.id).maybeSingle(),
      supabaseAdmin.from('club_camp_child_sessions').select('id', { count: 'exact', head: true }).eq('signup_id', signupId).in('state', [...CAMP_LIVE]),
    ]);
    if (signup.error ?? live.error) throw signup.error ?? live.error;
    const s = signup.data as { id: string; ref: string; contact_email: string; link_version: number } | null;
    if (!s) return false;
    const D = W.email.declinedAll, part = (live.count ?? 0) > 0;
    return await sendCampMail(org, event, 'club_camp_declined', {
      to: { id: s.id, ref: s.ref, contactEmail: s.contact_email, linkVersion: s.link_version },
      subject: W.email.declined.subject(event.name), heading: W.email.declined.subject(event.name),
      body: D.body(org.name, event.name, part), more: [...(fee ? [D.owed(part)] : []), D.page],
    });
  } catch (e) {
    console.error('[camp-signup] the whole sign-up’s email did not send:', e instanceof Error ? e.message : String(e));
    return false;
  }
}

type CampMoveChange = { kind: 'moved'; from: string; fromPriceCents: number; asked: boolean; fullBack: boolean; promiseEnded: boolean };

/** What a move's email says to a family that would rather not take it: everything back when that is promised, that an earlier promise is
 *  over, and how to say no to a dearer session. Null: the new session costs no more. */
function moveWayOut(change: CampMoveChange, r: Pick<MailRow, 'state' | 'price_cents'>, club: string, session: string): string | null {
  const E = W.email.changed;
  if (change.fullBack) return E.fullBack(club, session);
  if (change.promiseEnded) return E.promiseEnded(club);
  if ((r.price_cents ?? 0) <= change.fromPriceCents) return null;
  return change.asked ? E.asked(club) : E.dearer(club, r.state === 'accepted');
}

/**
 * The club moved a child to another session, or put them on the waitlist, with "Email the family" ticked (owner 2026-12-25): one
 * email naming the session, never the child, where the child now stands and what is owed, or owed back, for it. A family that will
 * owe more is emailed whatever the tick says, and one that has paid is told it may leave with everything back, unless it asked for
 * the move (owner 2026-12-30). The row is read as it is AFTER the press (`rowId`: a move's NEW row). A child the press offered a spot
 * at once gets the offer's own email and not this one. False: it didn't go.
 */
export async function sendCampChange(rowId: string, change: CampMoveChange | { kind: 'waitlisted' }): Promise<boolean> {
  if (!campsOpen()) return false;
  try {
    const mail = await readOneMail(rowId);
    if (!mail) return false;
    const { r, c, s, to } = mail;
    if (r.state === 'offered') return true;
    // Only an accepted child owes, or is owed, anything: the others need just the session's price as this family is charged it.
    const [m, due] = r.state === 'accepted'
      ? await Promise.all([readCampMoney(r.event_id, to.id).then(rows => rows.get(r.id)), readCampDue(to.id).then(rows => rows.find(d => d.row === r.id))])
      : [{ priceCents: r.price_cents ?? 0, heldCents: 0, owedCents: 0, clearingCents: 0 }, undefined];
    const E = W.email.changed;
    const place = E.place(r.state, c.org.name, s.name, r.waitlist_position);
    const line = m ? campChangeMoneyLine(r.state, { session: s.name, club: c.org.name, priceCents: m.priceCents, heldCents: m.heldCents, owedCents: m.owedCents,
      dueCents: due?.dueCents ?? m.owedCents, restDueOn: c.restDueOn, clearing: m.clearingCents > 0 }) : null;
    const wayOut = change.kind === 'moved' ? moveWayOut(change, r, c.org.name, s.name) : null;
    return await sendCampMail(c.org, c.event, change.kind === 'moved' ? 'club_camp_child_moved' : 'club_camp_waitlisted', {
      to, subject: E.subject(c.event.name), heading: E.heading,
      body: change.kind === 'moved' ? E.moved(c.org.name, change.from, s.name, c.event.name, sessionDaysLine(s)) : E.waitlisted(c.org.name, s.name, c.event.name, sessionDaysLine(s)),
      more: [place, line, wayOut, E.page].filter((x): x is string => !!x),
    }, c);
  } catch (e) {
    console.error('[camp-signup] a change email did not send:', e instanceof Error ? e.message : String(e));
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
  const [children, rows] = await Promise.all([
    fetchAll<{ id: string; position: number; first_name: string; answers_cleared_at: string | null }>((a, b) => supabaseAdmin
      .from('club_camp_children').select('id, position, first_name, answers_cleared_at').eq('signup_id', row.id).order('position').range(a, b)),
    fetchAll<{ id: string; child_id: string; session_id: string; state: CampChildState; waitlist_position: number | null; offer_until: string | null; ended_by: MyCampSession['endedBy']; taken_off: boolean }>((a, b) => supabaseAdmin
      .from('club_camp_child_sessions').select('id, child_id, session_id, state, waitlist_position, offer_until, ended_by, taken_off').eq('signup_id', row.id).order('id').range(a, b)),
  ]);
  const now = new Date().toISOString();
  const order = new Map(sortSessions(at.event.camp.sessions).map((s, i) => [s.id, i]));
  const sessionOf = new Map(at.event.camp.sessions.map(s => [s.id, s]));
  return {
    ok: true,
    signup: {
      id: row.id, version: row.link_version, ref: row.ref,
      children: children.map(c => ({
        id: c.id, position: c.position, firstName: c.first_name,
        // A declined child's answers are cleared too, on a sign-up kept while money is owed back (mig 677): they read Declined, not withdrawn.
        withdrawn: !!c.answers_cleared_at && !rows.some(r => r.child_id === c.id && r.state === 'declined'),
        sessions: rows.filter(r => r.child_id === c.id && sessionOf.has(r.session_id))
          .sort((a, b) => (order.get(a.session_id) ?? 0) - (order.get(b.session_id) ?? 0))
          .map(r => {
            const s = sessionOf.get(r.session_id)!;
            return {
              row: r.id, sessionId: s.id, name: s.name, when: sessionDaysLine(s),
              state: r.state, waitlistPosition: r.waitlist_position, offerUntil: r.offer_until, endedBy: r.ended_by, takenOff: r.taken_off,
              stateWords: familyStateWords({ state: r.state, waitlistPosition: r.waitlist_position, offerUntil: r.offer_until, takenOff: r.taken_off }),
              // A cancelled camp shows every session cancelled: no door on the page acts on it.
            cancelled: !!at.event.cancelledAt || !!s.cancelled, started: sessionStarted(s, now),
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
  // Session 4: a payment page open for this sign-up closes first; a payment that just finished is shown, never undone by a door.
  if (action === 'withdraw' || action === 'off' || action === 'give_up') {
    if (!(await leaveCampPage(org.id, mine.id))) return { ok: false, status: 409, error: MW.pay.elsewhere };
  }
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
    // C9: where the club takes online payments, a priced spot is kept by paying.
    if (action === 'keep' && (await readCampDue(mine.id)).some(d => d.row === row.row)) {
      const card = await readEventCardClub(org.id);
      if (card.kind === 'card' && card.ready) return { ok: false, status: 409, error: MW.pay.keepByPaying };
    }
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
  if (error.code === 'ES096') return { ok: false, status: 409, error: error.details === 'open' ? MW.pay.elsewhere : MW.ask.paidFirst };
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
 * Stops while camps are held (/review 2026-12-23): every offer email is held too, so a lapse then would offer the next child a
 * spot they never hear about, and lapse that one too, down the list. Held, an offer simply waits; the first run after the hold
 * opens lapses it and offers the next child with a fresh last day, emails and all. Only the clean-up runs through a hold.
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

/**
 * C13's clean-up: the whole sign-up 90 days after the camp, a decline 30 days after it, a child never placed 30 days after; a
 * sign-up owed money back waits until it is settled, its answers and files going on schedule (mig 671, item 9); and the names on
 * money records six years on. Runs whether camps are switched on or not (/legal S3 A5): it only deletes, and sends nothing.
 */
export async function runCampSweep(): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('club_camp_sweep');
  if (error) throw error;
  return Number(data) || 0;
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
  const refunds = kind === 'cancelled' ? await cancelRefunds(c.org, eventId) : null;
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
        ? { subject: E.cancelled.subject(s.name, c.event.name), body: E.cancelled.body(c.org.name, s.name, c.event.name, when), more: refunds?.lines.get(to.id) }
        : { subject: E.backOn.subject(s.name, c.event.name), body: E.backOn.body(c.org.name, s.name, c.event.name, when) };
    mails.push({ to, heading: w.subject, ...w });
  }
  const went = await sendCampBatch(c, `club_camp_session_${kind}`, mails);
  if (refunds) await finishCancelRefunds(refunds, new Set(mails.filter((_, i) => went[i]).map(m => m.to.id)));
  return tallySent(went);
}

const tallySent = (went: readonly boolean[]) => {
  const sent = went.filter(Boolean).length;
  return { sent, failed: went.length - sent };
};
/**
 * What a cancel gives back (Session 4): opened first, said in the cancel's own email, then asked of Stripe. A refund that couldn't be
 * opened or sent never stops the cancel or its email: the daily job finishes it.
 */
async function cancelRefunds(org: Org, eventId: string): Promise<{ lines: Map<string, string[]>; ids: Map<string, string> }> {
  const lines = new Map<string, string[]>();
  let ids = new Map<string, string>();
  try {
    ids = await openCancelledCampRefunds(org.id, eventId);
    for (const [signup, refund] of ids) lines.set(signup, await cancelledRefundLines(org, refund));
  } catch (e) {
    console.error('[camp-signup] a cancel’s refunds did not open (the daily job opens them):', e instanceof Error ? e.message : String(e));
  }
  return { lines, ids };
}
/** After the cancel's emails: the refunds they carried are told, and every refund goes out. */
async function finishCancelRefunds(refunds: { ids: Map<string, string> }, told: ReadonlySet<string>): Promise<void> {
  try {
    await markCampRefundsTold([...refunds.ids].filter(([signup]) => told.has(signup)).map(([, id]) => id));
    await sendCampRefunds([...refunds.ids.values()]);
  } catch (e) {
    console.error('[camp-signup] a cancel’s refunds were not all sent (the daily job sends them):', e instanceof Error ? e.message : String(e));
  }
}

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
  const refunds = kind === 'cancelled' ? await cancelRefunds(c.org, eventId) : null;
  const seen = new Set<string>();
  const mails: CampMail[] = [];
  for (const r of rows) {
    const to = mailSignup(r);
    if (!to || seen.has(to.id)) continue;
    seen.add(to.id);
    mails.push({ to, subject: E.subject(c.event.name), heading: E.subject(c.event.name), body: E.body(c.org.name, c.event.name, whenLine), more: refunds?.lines.get(to.id) });
  }
  const went = await sendCampBatch(c, `club_camp_${kind}`, mails);
  if (refunds) await finishCancelRefunds(refunds, new Set(mails.filter((_, i) => went[i]).map(m => m.to.id)));
  return tallySent(went);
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
