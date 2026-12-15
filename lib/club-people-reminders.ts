/**
 * PEOPLE REMINDERS — THE RULES AND THE EMAILS, PURE (Board Ready Stage 3, Session 3; ruling 10; /legal B5). Everything here is a
 * function of rows already read, so the unit tests hold the ruling without a database or a transport.
 *
 *   · TWO MILESTONES PER DOCUMENT, ONCE EACH: 'soon' from the day the club's Due soon window starts (sent on the first run on or
 *     after it, while the document is still before its date: "expires on {date}" stays true), and 'expiry' ON the expiry day
 *     only ("expired today" is true on no other day, so a missed day is skipped, never sent late and untrue).
 *   · A DATE ALREADY PASSED WHEN RECORDED SENDS NOTHING: a milestone whose day is on or before the day the document was recorded.
 *   · IT STOPS ON RENEWAL (only the current document is read), ROLE END (only a document a LIVE role needs, and only for a person
 *     helping now), AND THE PERSON'S SWITCH (`reminders_on`); the club's switch and the club's contact are the sweep's to check.
 *   · THE REASON LINE IS TRUE FOR THE ROLES THAT NEED THIS DOCUMENT (/legal condition b), never for a role that doesn't.
 *   · NO LINK, EVER: nothing here writes an anchor and every word is escaped (/legal condition f; the coach sender's guard).
 */
import { BOARD_ROLES } from './board-people';
import { dueSoonStarts, type DocLine, type DocStatus } from './club-people-documents';
import { roleMatchesKey, type NeedRole } from './club-document-types';
import { warmEmailDocument } from './email-envelope-warm';
import { familySenderName } from './email-club-identity';
import { MAIL, bodyParagraphs, esc, type ReplyMode } from './club-group-email-words';
import { PEOPLE_MAIL, REMINDER, reasonClause, type ReasonKind } from './club-people-reminder-words';
import type { OrgRole } from './types';

export type Milestone = 'soon' | 'expiry';

/** The milestone a document reaches on `today` (YYYY-MM-DD, the club's day), or null. `recordedOn` is the day it was recorded. */
export function milestoneDue(doc: { expiresOn: string | null; recordedOn: string }, today: string, dueSoonDays: number): Milestone | null {
  if (!doc.expiresOn) return null;
  if (today === doc.expiresOn) return doc.recordedOn < doc.expiresOn ? 'expiry' : null;
  const start = dueSoonStarts(doc.expiresOn, dueSoonDays);
  if (today >= start && today < doc.expiresOn) return doc.recordedOn < start ? 'soon' : null;
  return null;
}

/** Which of /legal's reason lines a role makes true. */
export function reasonKindOf(role: Pick<NeedRole, 'source' | 'seat'>): ReasonKind {
  if (role.source === 'rep_seat' || role.source === 'rep_invite') return 'coaching';
  if (role.source === 'league_coach') return 'league';
  if (role.source === 'member' && (BOARD_ROLES as readonly string[]).includes(role.seat ?? '')) return 'board';
  return 'helper';
}

/** The reason kinds of the LIVE roles that need a type (its Needed by keys). Empty = nobody live needs it = no reminder. */
export function reasonKindsFor(roles: readonly NeedRole[], neededBy: readonly string[]): Set<ReasonKind> {
  const out = new Set<ReasonKind>();
  for (const r of roles) if (r.live && neededBy.some(k => roleMatchesKey(r, k))) out.add(reasonKindOf(r));
  return out;
}

const p = (html: string) => `<p style="margin:0 0 0.75rem;white-space:pre-line;">${html}</p>`;
const small = (t: string) => `<p style="margin:0 0 0.35rem;font-size:0.875rem;color:#5b5b5b;">${esc(t)}</p>`;
const firstOf = (name: string | null | undefined) => (name ?? '').trim().split(/\s+/)[0] || null;

export interface RenderedMail { subject: string; html: string; text: string; fromName: string }

/** One document that reached a milestone today. */
export interface ReminderDoc { docName: string; milestone: Milestone; expiresOn: string }

/**
 * One person's reminder for the day, /legal's words exactly: the plain warm card, no band, no family footer, no unsubscribe, no
 * link. ONE EMAIL PER PERSON PER DAY (walk §675, call 2): every document that reached a milestone today is a line in it. With one
 * document the email is /legal's text word for word; with several, the lead and the renew line read in the plural.
 */
export function renderReminder(i: {
  club: string; first: string | null; docs: readonly ReminderDoc[];
  reasons: ReadonlySet<ReasonKind>; addedBy: string | null;
}): RenderedMail {
  const many = i.docs.length > 1;
  // The expiry day's first, then by date.
  const ordered = [...i.docs].sort((x, y) => (x.milestone === y.milestone ? x.expiresOn.localeCompare(y.expiresOn) : x.milestone === 'expiry' ? -1 : 1));
  const lines = ordered.map(d => ({ name: d.docName, tail: d.milestone === 'soon' ? REMINDER.soon(d.expiresOn) : REMINDER.expiry(d.expiresOn) }));
  const lead = many ? REMINDER.leadMany(i.club) : REMINDER.lead(i.club);
  const renew = many ? REMINDER.renewMany(i.club) : REMINDER.renew(i.club);
  const why = REMINDER.why(i.club, reasonClause(i.club, i.reasons));
  const added = i.addedBy ? REMINDER.added(i.addedBy, i.club) : null;
  const foot = MAIL.foot(i.club);
  const html = warmEmailDocument(
    p(esc(REMINDER.hello(firstOf(i.first))))
    + p(esc(lead))
    + (many
      ? p(lines.map(l => `<strong>${esc(l.name)}:</strong> ${esc(l.tail)}`).join('<br>'))
      : lines.map(l => p(`<strong>${esc(l.name)}:</strong> ${esc(l.tail)}`)).join(''))
    + p(esc(renew))
    + `<div style="margin-top:1.25rem;">${small(why)}${added ? small(added) : ''}${small(foot)}</div>`,
  );
  const text = [
    REMINDER.hello(firstOf(i.first)), lead, lines.map(l => `${l.name}: ${l.tail}`).join('\n'), renew, why, ...(added ? [added] : []), foot,
  ].join('\n\n');
  return { subject: REMINDER.subject(i.club), html, text, fromName: familySenderName(i.club) };
}

/** One line of a person's own list in "Email everyone who needs a document". */
export interface NeedLine { docName: string; status: 'missing' | 'expired' | 'soon'; expiresOn: string | null }

function needLineText(l: NeedLine): string {
  if (l.status === 'missing' || !l.expiresOn) return PEOPLE_MAIL.missing(l.docName);
  return l.status === 'expired' ? PEOPLE_MAIL.expired(l.docName, l.expiresOn) : PEOPLE_MAIL.soon(l.docName, l.expiresOn);
}

/** The window's Who rows (tab 6): everyone with a needed document Missing, Expired or Due soon; Missing or Expired only; a pick
 *  from the first. */
export type PeopleGroup = 'attention' | 'overdue' | 'picked';
export const personKey = (id: string) => `h:${id}`;

/** A person's own lines for this group: only documents a LIVE role of theirs needs (a document held without being needed
 *  is never chased), worst first as the card draws them. */
export function needLinesFor(lines: readonly DocLine[], group: PeopleGroup): NeedLine[] {
  const want: readonly DocStatus[] = group === 'overdue' ? ['missing', 'expired'] : ['missing', 'expired', 'soon'];
  return lines.filter(l => l.neededFor.length > 0 && want.includes(l.status))
    .map(l => ({ docName: l.type.name, status: l.status as NeedLine['status'], expiresOn: l.doc?.expiresOn ?? null }));
}

/**
 * Who a group reaches, read from the live lines: each person with at least one line, each once. A person whose own switch is
 * off ("Send {name} reminders") is LEFT OUT and counted: they asked not to be emailed about their documents. A pick is made
 * only from the first group, so a key for someone who no longer needs anything simply drops (the recount says so).
 */
export function choosePeople<P extends { id: string; remindersOn: boolean; lines: readonly DocLine[] }>(
  people: readonly P[], group: PeopleGroup, keys: readonly string[] = [],
): { people: (P & { need: NeedLine[] })[]; off: (P & { need: NeedLine[] })[] } {
  const picked = new Set(keys);
  const inGroup = people
    .map(p => ({ ...p, need: needLinesFor(p.lines, group === 'picked' ? 'attention' : group) }))
    .filter(p => p.need.length > 0 && (group !== 'picked' || picked.has(personKey(p.id))));
  return { people: inGroup.filter(p => p.remindersOn), off: inGroup.filter(p => !p.remindersOn) };
}

/**
 * One person's "Email everyone who needs a document": the sender's own words, then that person's own documents (never anyone
 * else's), then the colleague lines (who sent it, where replies go), the generic reason, the "added your address" line on a
 * first email to a typed address, and the foot. No link.
 */
export function renderPeopleEmail(i: {
  club: string; mode: ReplyMode; sender: { name: string; role: OrgRole }; subject: string; body: string;
  first: string | null; lines: readonly NeedLine[]; addedBy: string | null;
}): RenderedMail {
  const paras = bodyParagraphs(i.body);
  const list = i.lines.map(needLineText);
  const who = `${MAIL.senderLine(i.mode, i.club, i.sender)} ${MAIL.replyLine(i.mode, i.club, i.sender.name)}`;
  const why = PEOPLE_MAIL.why(i.club, i.mode === 'club' ? i.club : i.sender.name);
  const added = i.addedBy ? REMINDER.added(i.addedBy, i.club) : null;
  const foot = MAIL.foot(i.club);
  const html = warmEmailDocument(
    p(esc(REMINDER.hello(firstOf(i.first))))
    + paras.map(t => p(esc(t))).join('')
    + p(`${esc(PEOPLE_MAIL.listHeading)}<br>${list.map(esc).join('<br>')}`)
    + `<div style="margin-top:1.25rem;">${small(who)}${small(why)}${added ? small(added) : ''}${small(foot)}</div>`,
  );
  const text = [REMINDER.hello(firstOf(i.first)), ...paras, [PEOPLE_MAIL.listHeading, ...list].join('\n'), who, why, ...(added ? [added] : []), foot].join('\n\n');
  return { subject: i.subject, html, text, fromName: familySenderName(i.club) };
}
