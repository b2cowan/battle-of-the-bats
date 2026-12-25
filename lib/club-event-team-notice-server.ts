import 'server-only';
/**
 * WHAT A TEAM HEARS WHEN THE CLUB MOVES OR CANCELS AN EVENT IT SENT A LIST TO (Board Ready Stage 5 Part 5 Session 3, part 4;
 * ruling 56; drawing BOARD_READY_STAGE5_P5_S3P4_DRAWINGS.html tabs 3 and 5; mig 641).
 *
 * One email and one bell notice per team, to its head coaches and money people (the people part 3's answer emails reach), naming no
 * one on the list (/legal S12: who sent it and why; a reply reaches a person). A cancel carries the credit note whole (/accounting
 * M1). Best-effort, team by team: the move or cancel has landed whatever happens here, and a failed email leaves the bell standing.
 */
import { supabaseAdmin } from './supabase-admin';
import { escapeHtml, sendEmail, wrap, SITE_URL } from './email';
import { warmEmailButton, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { notify } from './notify';
import { noticeReach } from './notice-email-choice';
import { resolveCoachUserIdentities } from './db';
import { isTeamMoneyMember, listActiveStaffForTeams } from './coach-membership';
import { moneySectionHref } from './coach-money-links';
import { clubPublicContact } from './club-email-context';
import { familyReplyPlan } from './email-club-identity';
import { teamNoteForEmail } from './club-event-receipt-server';
import { readTeamBills, type TeamBill } from './club-event-team-bill-server';
import { formatShortWeekdayDate, formatStoredDate } from './timezone';
import { money } from './club-event-price';
import { moveWhen, movedEnds } from './club-event-move';
import { MOVE_WORDS } from './club-event-move-words';
import { TEAM_SIGNUP_WORDS as T } from './club-event-team-words';
import { TEAM_BILL_WORDS as BW } from './club-event-team-bill-words';
import { emailWhen, type ClubEvent } from './club-events';

type Org = { id: string; name: string; slug: string };

/** One team's notice, as it will be sent. */
type TeamNotice = {
  teamId: string; teamName: string; subject: string; paragraphs: string[]; noteLines: string[] | null;
  bellTitle: string; bellBody: string; kind: 'club_event_team_moved' | 'club_event_team_cancelled'; eventId: string; paymentId: string | null;
};

export type TeamsTold = { told: number; failed: string[] };

/** Sends each notice; a team none of whose wanted emails went is named in `failed` (its bell still stands). */
async function sendTeamNotices(org: Org, notices: readonly TeamNotice[], actorUserId: string | null): Promise<TeamsTold> {
  if (!notices.length) return { told: 0, failed: [] };
  const [staff, contact] = await Promise.all([
    listActiveStaffForTeams(notices.map(n => n.teamId)),
    clubPublicContact(org.id),
  ]);
  const reply = familyReplyPlan({ kind: 'system', clubName: org.name, clubContact: contact });
  const replyLine = reply.replyTo ? T.notice.replyTell(org.name) : reply.line;
  const people = staff.filter(isTeamMoneyMember);
  const ids = [...new Set(people.map(m => m.userId))];
  const [who, reach] = await Promise.all([resolveCoachUserIdentities(org.id, ids), noticeReach(org.id, ids)]);
  // Each team at once, and each team's bell beside its emails: the club's Move or Cancel press waits on all of them.
  const results = await Promise.all(notices.map(async (n): Promise<boolean> => {
    const mine = people.filter(m => m.teamId === n.teamId);
    if (!mine.length) return false;
    const link = `${SITE_URL}${moneySectionHref(`/${org.slug}/coaches/teams/${n.teamId}`, 'club')}`;
    const html = wrap([
      warmEmailParagraph(escapeHtml(T.notice.greeting)),
      ...n.paragraphs.map(p => warmEmailParagraph(escapeHtml(p))),
      ...(n.noteLines ? [warmEmailParagraph(n.noteLines.map(escapeHtml).join('<br>'))] : []),
      warmEmailButton(escapeHtml(BW.moved.link), escapeHtml(link)),
      warmEmailSmall(escapeHtml(`${BW.told.because(org.name, n.teamName)} ${replyLine}`)),
    ].join(''));
    const bell = notify({
      orgId: org.id, eventType: n.kind, title: n.bellTitle, body: n.bellBody,
      userIds: mine.map(m => m.userId), excludeUserIds: actorUserId ? [actorUserId] : [],
      link: moneySectionHref(`/${org.slug}/coaches/teams/${n.teamId}`, 'club'),
      metadata: { teamId: n.teamId, eventId: n.eventId, paymentId: n.paymentId },
    }).catch(e => console.error('[club-event-team-notice] a bell failed (the change landed):', e instanceof Error ? e.message : String(e)));
    // Someone who turned these emails off is told by the bell, as they chose. A team where everyone did is never one the club is
    // warned it missed, but their choice never hides a teammate's email that failed. A team whose people all paused heard nothing.
    // `sendEmail` answers a refusal with a status, never a throw, so only 'sent' counts.
    const emailTo = mine.filter(m => reach(m.userId, n.kind) === 'email');
    const [, sends] = await Promise.all([bell, Promise.all(emailTo.map(m => {
      const email = who.get(m.userId)?.email;
      return email
        ? sendEmail(email, n.subject, html, { kind: n.kind, orgId: org.id, replyTo: reply.replyTo }).then(r => r.status === 'sent')
          .catch(e => { console.error('[club-event-team-notice] an email failed (the change landed):', e instanceof Error ? e.message : String(e)); return false; })
        : Promise.resolve(false);
    }))]);
    return emailTo.length ? sends.some(Boolean) : mine.some(m => reach(m.userId, n.kind) === 'bell');
  }));
  return { told: results.filter(Boolean).length, failed: notices.filter((_, k) => !results[k]).map(n => n.teamName) };
}

/** "Fri, Jun 11". */
const dayOf = (ymd: string): string => formatShortWeekdayDate(ymd);
/** "Jul 3", the take-off window's end and a past day in a sentence. */
const shortDay = (ymd: string): string => formatStoredDate(ymd, { withYear: false });

/** `promised` (mig 648): a move promised the team a full refund (this move ticked, an earlier one, or the bill's old line). */
export type MovedTeam = { signupId: string; teamId: string; teamName: string; paymentId: string | null; requestId: string | null; promised: boolean };

/** Part 4, the MOVE (tab 3): each team that sent a list hears the new day and what its list and bill do now. */
export async function tellTeamsMoved(org: Org, before: ClubEvent, after: ClubEvent, teams: readonly MovedTeam[],
  actorUserId: string | null): Promise<TeamsTold> {
  if (!teams.length) return { told: 0, failed: [] };
  const W = BW.moved;
  const E = MOVE_WORDS.email;
  const [bills, counts] = await Promise.all([
    readTeamBills(org.id, { eventId: after.id }),
    peopleOn(teams.map(t => t.signupId)),
  ]);
  const billOf = new Map(bills.map(b => [b.id, b]));
  const until = shortDay(after.startsOn);
  // §673 call 4: the bell names what moved, as the room does (a venue-only or time-only move kept the day).
  const place = (e: ClubEvent) => ({ day: e.startsOn, allDay: e.allDay, startTime: e.startTime, venue: e.location });
  const bellTo = movedEnds([{ at: '', refundAll: false, from: place(before), to: place(after) }], dayOf)?.to ?? dayOf(after.startsOn);
  const notices = teams.map((t): TeamNotice => {
    const bill = t.paymentId ? billOf.get(t.paymentId) ?? null : null;
    const n = counts.get(t.signupId) ?? 0;
    const paragraphs = [W.lead(org.name, after.name), `${E.now(moveWhen(after), after.location)} ${E.before(moveWhen(before), before.location)}`];
    // /legal M2, M3 (mig 648): the refund side's words only when a move promised it; otherwise the club's policy decides.
    if (!bill) {
      paragraphs.push(W.stayNoBill(t.teamName, n), W.takeOffNoBill(until));
    } else {
      paragraphs.push(moneyLine(org.name, t.teamName, n, bill));
      paragraphs.push(!t.promised ? W.takeOffPolicy(org.name, until)
        : bill.paidCents > 0 ? `${W.takeOff(org.name, until)} ${W.paidBack(org.name)}` : W.takeOff(org.name, until));
      const asked = bill.request?.state === 'open' ? bill.request.adults + bill.request.children : 0;
      if (asked) paragraphs.push(t.promised ? W.request(org.name, asked) : W.requestPolicy(org.name, asked));
    }
    return {
      teamId: t.teamId, teamName: t.teamName, subject: W.subject(after.name), paragraphs, noteLines: null,
      bellTitle: W.bellTitle(after.name, bellTo), bellBody: bill && !t.promised ? W.bellBodyPolicy(until) : W.bellBody(until),
      kind: 'club_event_team_moved', eventId: after.id, paymentId: t.paymentId,
    };
  });
  return sendTeamNotices(org, notices, actorUserId);
}

/** The move email's money line, by where the bill stands (tab 3). */
function moneyLine(club: string, team: string, n: number, b: TeamBill): string {
  const W = BW.moved;
  const total = money(b.owedCents);
  if (b.uncoveredCents === 0 && b.waitingCents === 0 && b.paidCents > 0) return W.stayPaid(team, n, total);
  if (b.waitingCents > 0 && b.uncoveredCents === 0) return W.staySent(team, n, total, club, shortDay(b.sent?.on ?? b.dueOn));
  const sentSoFar = b.paidCents + b.waitingCents;
  if (sentSoFar > 0) return W.stayPart(team, n, total, money(sentSoFar), money(b.uncoveredCents), dayOf(b.dueOn));
  return W.stayUnpaid(team, n, total, dayOf(b.dueOn));
}

async function peopleOn(signupIds: readonly string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!signupIds.length) return out;
  const { data, error } = await supabaseAdmin.from('club_event_signup_people').select('signup_id')
    .in('signup_id', [...signupIds]).eq('coming', true);
  if (error) throw error;
  for (const r of (data ?? []) as { signup_id: string }[]) out.set(r.signup_id, (out.get(r.signup_id) ?? 0) + 1);
  return out;
}

/** What the cancel function returns for one team list (mig 641, club_event_team_cancel). */
export type CancelledTeam = {
  signupId: string; teamId: string; teamName: string; paymentId: string | null;
  kind: 'none' | 'unpaid' | 'refund' | 'waiting'; people: number; billedCents: number; creditedCents: number;
  creditNote: string | null; version: string | null; paidCents: number; givenBeforeCents: number; backCents: number;
  waitingCents: number; unsentCents: number; requestClosed: boolean;
};

/** Part 4, the CANCEL (tab 5): each team that sent a list hears it once, with its credit note whole and what comes back. */
export async function tellTeamsCancelled(org: Org, event: ClubEvent, teams: readonly CancelledTeam[], actorUserId: string | null): Promise<TeamsTold> {
  if (!teams.length) return { told: 0, failed: [] };
  const W = BW.cancelled;
  const bills = await readTeamBills(org.id, { eventId: event.id });
  const billOf = new Map(bills.map(b => [b.id, b]));
  const when = `${emailWhen(event)}, at ${event.location}`;
  const notices = await Promise.all(teams.map(async (t): Promise<TeamNotice> => {
    const bill = t.paymentId ? billOf.get(t.paymentId) ?? null : null;
    const lead = W.lead(org.name, event.name, when);
    if (!bill) {
      return {
        teamId: t.teamId, teamName: t.teamName, subject: W.subject(event.name),
        paragraphs: [W.noBill(org.name, event.name, t.people)], noteLines: null,
        bellTitle: W.bellTitle(event.name), bellBody: W.bellNoBill, kind: 'club_event_team_cancelled', eventId: event.id, paymentId: null,
      };
    }
    const billed = money(t.billedCents);
    const paragraphs = [lead];
    if (t.kind === 'waiting') {
      const sent = bill.sent;
      // Money already received is on the club's list too: say it first, then the amount still waiting (legal S3_4 M2).
      let line = t.backCents > 0
        ? `${W.paid(t.teamName, billed, money(t.backCents), org.name)} ${W.sentToo(org.name, money(t.waitingCents), shortDay(sent?.on ?? event.startsOn))}`
        : W.sent(t.teamName, billed, org.name, money(t.waitingCents), shortDay(sent?.on ?? event.startsOn));
      if (t.unsentCents > 0) line += ` ${W.unsent(money(t.unsentCents))}`;
      paragraphs.push(line);
    } else if (t.kind === 'refund' && t.givenBeforeCents > 0) {
      paragraphs.push(W.given(t.teamName, billed, money(t.paidCents), money(t.givenBeforeCents), bill.backGivenOn ? shortDay(bill.backGivenOn) : '', org.name, money(t.backCents)));
    } else if (t.kind === 'refund') {
      paragraphs.push(W.paid(t.teamName, billed, money(t.backCents), org.name));
    } else {
      paragraphs.push(t.requestClosed && bill.request ? `${W.unpaid(t.teamName, billed)} ${W.requestClosed(bill.request.adults + bill.request.children)}` : W.unpaid(t.teamName, billed));
    }
    if (t.version && !t.creditNote) paragraphs.push(W.reissued(Number(t.version)));
    // Team by team (review 12-13): a note that fails to read sends the notice without its lines (the note stays on the bill) rather
    // than rejecting every team's notice with it.
    const noteLines = t.creditNote ? await teamNoteForEmail(org.id, bill.id, t.creditNote).catch(e => {
      console.error('[club-event-team-notice] the cancel note read failed:', e instanceof Error ? e.message : String(e));
      return null;
    }) : null;
    return {
      teamId: t.teamId, teamName: t.teamName, subject: W.subject(event.name), paragraphs, noteLines,
      bellTitle: W.bellTitle(event.name),
      bellBody: t.backCents > 0 && t.waitingCents > 0 ? W.bellOwesAndWaiting(org.name, money(t.backCents), money(t.waitingCents))
        : t.backCents > 0 ? W.bellOwes(org.name, money(t.backCents))
        : t.waitingCents > 0 ? W.bellWaiting(org.name, money(t.waitingCents)) : W.bellNothing,
      kind: 'club_event_team_cancelled', eventId: event.id, paymentId: bill.id,
    };
  }));
  return sendTeamNotices(org, notices, actorUserId);
}

