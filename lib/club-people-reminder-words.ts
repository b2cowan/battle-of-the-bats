/**
 * PEOPLE, SESSION 3 — every word of the reminders, the "Email everyone who needs a document" window, the warning, and "Your
 * documents" (Board Ready Stage 3; rulings 10, 11, 12). Pure and client-safe.
 *
 * Sources, in the order they win:
 *   · /legal (docs/agents/legal/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md "Wording"): THE REMINDER EMAIL, WORD FOR WORD —
 *     the subject, every body line, the reason lines, the "added your address" line and the foot. ⚖ Pinned by the guard test;
 *     /marketing may not reword them. No link, no price, no result.
 *   · the words record (docs/agents/brand/BOARD_READY_STAGE3_PEOPLE_WORDS.md): "Email everyone who needs a document", "Up to
 *     date", the three warning lines, "Send {name} reminders".
 *   · the drawing (tabs 4, 6, 7, 8A and 9) for the rest; the Session 3 /marketing pass for anything none of them words.
 */
import { formatStoredDate } from './timezone';
import { possessive } from './utils';

const long = (day: string) => formatStoredDate(day, { longMonth: true });

/** Who the email is for, from the roles that need THIS document: the four /legal lines, joined when several are true (tab 9). */
export type ReasonKind = 'board' | 'coaching' | 'league' | 'helper';

/**
 * The reason line's clause (/legal: "you're on {Club}'s coaching staff", "you coach in {Club}'s house league", "you're on
 * {Club}'s board", "{Club} lists you as a helper"). Several true ones read as one (tab 9: "you're on Riverdale Minor Ball's
 * board and its coaching staff"); "lists you as a helper" is said only when nothing narrower is true.
 */
export function reasonClause(club: string, kinds: ReadonlySet<ReasonKind>): string {
  const on = [kinds.has('board') ? 'board' : null, kinds.has('coaching') ? 'coaching staff' : null].filter((x): x is string => !!x);
  if (on.length === 0 && !kinds.has('league')) return `${club} lists you as a helper`;
  const first = on.length === 0 ? null : `you’re on ${possessive(club)} ${on[0]}${on[1] ? ` and its ${on[1]}` : ''}`;
  if (!kinds.has('league')) return first!;
  return first ? `${first}, and you coach in its house league` : `you coach in ${possessive(club)} house league`;
}

/** /legal's reminder, word for word. The document's name is in the body only, never the subject (/legal finding 4). */
export const REMINDER = {
  subject: (club: string) => `A reminder from ${club}`,
  hello: (first: string | null) => (first ? `Hello ${first},` : 'Hello,'),
  lead: (club: string) => `${club} keeps a few documents for the people who help run it. One of yours needs attention.`,
  /** The document line's tail after "{Document name}: " (the name is bold in the HTML, as drawn). */
  soon: (expiresOn: string) => `expires on ${long(expiresOn)}.`,
  expiry: (expiresOn: string) => `expired today, ${long(expiresOn)}.`,
  renew: (club: string) => `To renew it, get a new one and send it to ${club}: reply to this email.`,
  /** Owner call 2 of walk §675 (2026-12-15): one email a day per person, listing every document that reached a milestone. The
   *  singular lines above stay word for word when only one did; these are their plurals (/legal to confirm). */
  leadMany: (club: string) => `${club} keeps a few documents for the people who help run it. Some of yours need attention.`,
  renewMany: (club: string) => `To renew them, get new ones and send them to ${club}: reply to this email.`,
  why: (club: string, reason: string) =>
    `You got this because ${reason}. ${club} decides what to keep and for how long. To ask what it holds about you, to have something corrected or deleted, or to stop these reminders, reply to this email.`,
  /** Only on the first email ever to an address the club typed (Add a person, the import). */
  added: (adder: string, club: string) => `${adder} at ${club} added your address.`,
};

/** "Email everyone who needs a document" (ruling 10; tab 6). The email each person gets lists their own documents. */
export const PEOPLE_MAIL = {
  /** The Documents tab's door and the window's title: one phrase (the words record). */
  door: 'Email everyone who needs a document',
  who: {
    attention: { label: 'Missing, expired or due soon', hint: 'Everyone helping now with a document that needs attention' },
    overdue: { label: 'Missing or expired', hint: 'Leave out anyone whose document is only due soon' },
    picked: { label: 'People I pick', hint: 'From those who need a document' },
  },
  /** The To line a send is recorded under (the record never names a document or a person). */
  groupLabel: {
    attention: 'Everyone with a document that needs attention',
    overdue: 'Everyone with a document missing or expired',
    picked: (n: number) => `${n} ${n === 1 ? 'person' : 'people'} picked`,
  },
  /** The subject a People email starts with: the reminder's own (/legal's neutral subject). */
  subjectPrefill: (club: string) => REMINDER.subject(club),
  /** /legal re-check 2026-12-14: the subject can show on a lock screen, so it stays general (as the reminder's does). */
  subjectHint: 'Keep the subject general. It can show on a lock screen.',
  messagePlaceholder: 'Say what you need and by when. Each person’s own documents are listed under your message.',
  readers: 'Anyone who can open People sees that it was sent. Those who can also open Communications can read it there and see who it reached.',
  foot: (n: number) => `${n} ${n === 1 ? 'person' : 'people'}. Each gets their own email.`,
  /** `when`: the date as the screen writes it ("Dec 14", with the year when it isn't this one). */
  lastSent: (when: string, by: string, n: number) => `Last sent ${when} by ${by}, to ${n} ${n === 1 ? 'person' : 'people'}.`,
  nobody: 'No one needs a document right now.',
  /** Owner call 1 of walk §675 (2026-12-15): this email follows the Communications switch, like every other group email. */
  // /legal recheck 2026-12-15: it is the MEMBER's Communications access, so it says "isn't open to you"; no promise about reminders.
  commsOff: 'Group email isn’t open to you. Ask an owner or admin to turn on Communications for you.',
  /** What a person sees of a pick: their own documents, named (only the sender sees this, never a recipient). */
  needs: (n: number) => `${n} ${n === 1 ? 'document needs' : 'documents need'} attention`,
  // In the email, under the sender's words: that person's own documents, one line each.
  listHeading: 'Your documents that need attention:',
  missing: (doc: string) => `${doc}: not on file.`,
  expired: (doc: string, day: string) => `${doc}: expired on ${long(day)}.`,
  soon: (doc: string, day: string) => `${doc}: expires on ${long(day)}.`,
  /** The generic stored reason (/legal finding 4): never "because your check expired". */
  why: (club: string, by: string) =>
    `You got this because ${by} picked you. ${club} decides what to keep and for how long. To ask what it holds about you, to have something corrected or deleted, or to stop these emails, reply to this email.`,
  /** The window's one statement (the colleague window's, for this kind). */
  statement: (mode: 'club' | 'sender', club: string, address: string) => mode === 'club'
    ? `Emails each person you pick, one email each, with their own documents listed. Replies go to ${club} at ${address}.`
    : `Emails each person you pick, one email each, with their own documents listed. Replies come to you at ${address}.`,
  statementPhone: (mode: 'club' | 'sender') => mode === 'club'
    ? 'Emails each person their own documents. Replies go to the club.' : 'Emails each person their own documents. Replies come to you.',
  /** A person whose "Send {name} reminders" switch is off is left out: they asked not to be emailed about documents. */
  wontRemindersOff: 'Reminders are off for them, so they won’t get it',
  remindersOffFoot: (n: number) => (n === 1 ? 'One person has reminders off and won’t get it.' : `${n} people have reminders off and won’t get it.`),
  /** A People email that stopped partway: never finished from its record (each list was as it stood when it went). */
  noFinish: 'It stopped before everyone got it. Those it reached are marked Sent. To reach the others, send a new email from People.',
  // Refusals.
  changed: 'Who needs a document changed while you were writing. Check the list and send again.',
  pick: 'Pick at least one person.',
  /** A person with no name on file yet (a typed address only). */
  noName: 'A person with no name yet',
};

/** The warning where the club puts someone on a team (ruling 11; words record L84–86). Never blocks; never in the coach portal. */
export const WARN = {
  list: (docs: readonly string[]) => (docs.length <= 1 ? docs[0] ?? '' : `${docs.slice(0, -1).join(', ')} or ${docs[docs.length - 1]}`),
  /** House league: "Priya Raman has no Vulnerable sector check on file. Priya is still added. You can record one in People." */
  league: (name: string, first: string, missing: readonly string[], expired: readonly { doc: string; on: string }[]) => [
    missing.length ? `${name} has no ${WARN.list(missing)} on file.` : null,
    ...expired.map(e => `${possessive(name)} ${e.doc} expired on ${formatStoredDate(e.on)}.`),
    `${first} is still added.`,
    missing.length ? `You can record ${missing.length === 1 ? 'one' : 'them'} in People.` : null,
  ].filter(Boolean).join(' '),
  /** The rep invitation: "Chris Doyle has no First aid on file, and a head coach needs one. You can still send the invitation." */
  rep: (name: string, seat: string, missing: readonly string[], expired: readonly { doc: string; on: string }[]) => [
    missing.length ? `${name} has no ${WARN.list(missing)} on file, and ${articled(seat)} needs ${missing.length === 1 ? 'one' : 'them'}.` : null,
    ...expired.map(e => `${possessive(name)} ${e.doc} expired on ${formatStoredDate(e.on)}.`),
    'You can still send the invitation.',
  ].filter(Boolean).join(' '),
  open: 'Open in People',
  /** The staff chip when several are lacking: "First aid certificate and 1 more". */
  more: (doc: string, n: number) => `${doc} and ${n} more`,
};

const articled = (seat: string) => `${/^[aeiou]/i.test(seat) ? 'an' : 'a'} ${seat.toLowerCase()}`;

/** Where "Your documents" lives: a signed-in page of its own, as "Your family" is (/family). */
export const OWN_DOCUMENTS_PATH = '/documents';

/** "Your documents" in the account menu (ruling 12; tab 8A). Read-only. */
export const YOURS = {
  menu: 'Your documents',
  title: 'Your documents',
  at: (club: string) => `Your documents at ${club}`,
  lede: (club: string, contact: string | null) =>
    contact
      ? `What ${club} keeps for you. To send an updated document, reply to the club’s reminder or email ${contact}.`
      : `What ${club} keeps for you. To send an updated document, reply to the club’s reminder, or ask the club for its contact.`,
  colDocument: 'Document',
  colStatus: 'Status',
  colExpires: 'Expires',
  colFile: 'File',
  open: 'Open',
  noFile: 'No file',
  never: 'Never',
  none: '—',
  empty: 'The club keeps no documents for you.',
  nothing: 'No club keeps documents for you.',
  openFailed: 'The file didn’t open. Try again.',
  notRecorded: 'The file wasn’t opened, because the club couldn’t record it. Try again.',
  loadFailed: 'Your documents didn’t load. Try again.',
};

/** The club's side of reminders: the per-person switch (tab 3) and the no-contact line (tab 4; Settings and Documents). */
export const REMINDER_SIDE = {
  switchLabel: (first: string) => `Send ${first} reminders`,
  switchHint: (first: string) => `An email before a document expires and on the day it does. Off also leaves ${first} out of “Email everyone who needs a document”. Turn off if ${first} asks you to.`,
  switchSaved: 'Saved',
  switchFailed: 'That didn’t save. Try again.',
  noContact: 'Reminders aren’t going out, because the club has no contact email for people to reply to.',
  noContactDoor: 'Add one on the public site',
};
