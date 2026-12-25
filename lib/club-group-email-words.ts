/**
 * CLUB COMMUNICATIONS — THE WORDS (Stage 1). Every sentence the club's email to its coaches and its board says, and every
 * new sentence the Communications engine adds to family email (the reply choice, the club-inbox copy, the clock), in ONE
 * block so the Close's /marketing pass is one read.
 *
 * Spec: docs/agents/legal/CLUB_COMMUNICATIONS_STAGE1.md, "Build-prompt checklist 2026-11-16" §2b and "Addendum 2026-11-17"
 * (the both-modes table). ⚖ The From, the sender line, the reply line, the reason lines, the removal line and the foot are
 * PINNED by the build guard (tests/unit/club-group-email-guard.test.ts): /marketing may reword the windows' words, never
 * reduce what a pinned line states. Never "notice", "formal notice" or "directors" for the board (legal §2b).
 *
 * Client-safe and pure: the windows (Session 3) and the guard test import this; the sender renders through it. It imports no
 * family module (legal §2a.4: colleague mail never wears the family envelope).
 */
import { warmEmailDocument } from './email-envelope-warm';
import { familySenderName, platformLineWords } from './email-club-identity';
import { BOARD_ROLES, roleWithArticle } from './board-people';
import { ROLE_LABEL } from './member-access';
import { pluralize, possessive } from './utils';
import type { OrgRole } from './types';

export type ColleagueKind = 'coaches' | 'board';
/** R2: 'club' = replies to the club's public contact and the email names the club; 'sender' = to the sender. */
export type ReplyMode = 'club' | 'sender';
/** Why a person got it, from their OWN role (legal C8) — never from the group label. */
export type ColleagueBasis = 'rep_staff' | 'house_league' | 'picked' | 'board';

export const BOARD_SEATS = BOARD_ROLES;
export type BoardSeat = (typeof BOARD_SEATS)[number];

/** "3 coaches" / "1 board member": the people a colleague email reaches, said for its kind. */
/** 'people': People's "Email everyone who needs a document" (Board Ready Stage 3), drawn on this same window. */
export type WindowKind = ColleagueKind | 'people';
const whoWord = (kind: WindowKind, n: number) => kind === 'board' ? pluralize(n, 'board member', 'board members')
  : kind === 'people' ? pluralize(n, 'person', 'people') : pluralize(n, 'coach', 'coaches');

// ── The email itself (pinned) ─────────────────────────────────────────────────────────────────────────────────────────────

export const MAIL = {
  greeting: (first: string | null) => (first ? `Hi ${first},` : 'Hi,'),
  /** {Sender} ({Role}, {Club}) sent this. — or, in club mode, {Club} sent this. (C5: every colleague kind.) */
  senderLine: (mode: ReplyMode, club: string, sender: { name: string; role: OrgRole }) =>
    mode === 'club' ? `${club} sent this.` : `${sender.name} (${ROLE_LABEL[sender.role]}, ${club}) sent this.`,
  replyLine: (mode: ReplyMode, club: string, senderName: string) =>
    `Reply to this email to reach ${mode === 'club' ? club : senderName}.`,
  removalLine: (mode: ReplyMode, club: string, senderName: string) =>
    `Not right for you? Reply and tell ${mode === 'club' ? club : senderName}.`,
  reason: {
    rep_staff: (club: string) => `You get it because you're on ${possessive(club)} coaching staff.`,
    house_league: (club: string) => `You get it because you coach in ${possessive(club)} house league.`,
    picked: (mode: ReplyMode, club: string, senderName: string) =>
      mode === 'club' ? `You get it because ${club} picked you for this email.` : `You get it because ${senderName} picked you.`,
    /** Built ONLY from a seat in BOARD_SEATS: a role outside it throws (legal §2a.7, T3). */
    board: (club: string, role: string) => {
      if (!(BOARD_SEATS as readonly string[]).includes(role)) throw new Error(`not a board seat: ${role}`);
      return `You get it because you're on ${possessive(club)} board in FieldLogicHQ, as ${roleWithArticle(role)}.`;
    },
  },
  /** "Sent through FieldLogicHQ, the software {Club} uses." — plain text, no link (legal §2b). */
  foot: (club: string) => { const w = platformLineWords(club); return `${w.lead}FieldLogicHQ${w.tail}`; },
  from: (club: string) => familySenderName(club),
};

/** Where a window's replies can go, as the server reads it live (never stored): the club's public contact, the sender's own
 *  address, and the one a window opens on (R2: the club when it has a contact, else the sender). */
export interface ReplyChoices {
  club: { name: string; address: string } | null;
  me: { address: string } | null;
  default: ReplyMode;
}

interface ColleagueMailInput {
  club: string;
  mode: ReplyMode;
  sender: { name: string; role: OrgRole };
  recipient: { firstName: string | null; basis: ColleagueBasis; boardRole: string | null };
  subject: string;
  body: string;
}

/** The reason line for one recipient, from their own basis (C8). */
export function reasonLine(i: Pick<ColleagueMailInput, 'club' | 'mode' | 'sender' | 'recipient'>): string {
  const { club, mode, sender, recipient: r } = i;
  if (r.basis === 'board') return MAIL.reason.board(club, r.boardRole ?? '');
  if (r.basis === 'picked') return MAIL.reason.picked(mode, club, sender.name);
  return r.basis === 'rep_staff' ? MAIL.reason.rep_staff(club) : MAIL.reason.house_league(club);
}

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** The sender's own message, as paragraphs: blank lines split them, single line breaks are kept. Never scanned (legal). */
export function bodyParagraphs(body: string): string[] {
  return body.replace(/\r\n?/g, '\n').split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
}

/**
 * One colleague email, rendered: the plain warm card (no club band, no family footer, no unsubscribe). Structurally it
 * CANNOT carry a link: nothing here writes an anchor, and every word is escaped (legal §2a.3, T1).
 */
export function renderColleagueEmail(i: ColleagueMailInput): { subject: string; html: string; text: string; fromName: string } {
  const lines = [
    `${MAIL.senderLine(i.mode, i.club, i.sender)} ${MAIL.replyLine(i.mode, i.club, i.sender.name)}`,
    reasonLine(i),
    MAIL.removalLine(i.mode, i.club, i.sender.name),
  ];
  const foot = MAIL.foot(i.club);
  const paras = bodyParagraphs(i.body);
  const p = (t: string) => `<p style="margin:0 0 0.75rem;white-space:pre-line;">${esc(t)}</p>`;
  const small = (t: string) => `<p style="margin:0 0 0.35rem;font-size:0.85rem;">${esc(t)}</p>`;
  const html = warmEmailDocument(
    `${p(MAIL.greeting(i.recipient.firstName))}${paras.map(p).join('')}`
    + `<div style="margin-top:1.25rem;">${lines.map(small).join('')}${small(foot)}</div>`,
  );
  const text = [MAIL.greeting(i.recipient.firstName), ...paras, '', ...lines, foot].join('\n\n');
  return { subject: i.subject, html, text, fromName: MAIL.from(i.club) };
}

/** The club-inbox copy of a coach email (R4): a colleague copy to the club itself. Never the board (legal addendum 6a). */
export function renderInboxCopy(i: { club: string; mode: ReplyMode; senderName: string; groupLabel: string; reached: number; subject: string; body: string }): { subject: string; html: string } {
  const p = (t: string) => `<p style="margin:0 0 0.75rem;white-space:pre-line;">${esc(t)}</p>`;
  const lead = INBOX_COPY.coachLead(i.club, i.reached, i.groupLabel);
  const html = warmEmailDocument(
    `${p(lead)}${p(`${INBOX_COPY.subjectLabel}: ${i.subject}`)}${bodyParagraphs(i.body).map(p).join('')}`
    + `${p(MAIL.replyLine(i.mode, i.club, i.senderName))}<p style="margin:1rem 0 0;font-size:0.85rem;">${esc(MAIL.foot(i.club))}</p>`,
  );
  return { subject: INBOX_COPY.subject(i.subject), html };
}

export const INBOX_COPY = {
  subject: (s: string) => `Copy: ${s}`,
  subjectLabel: 'Subject',
  coachLead: (club: string, n: number, label: string) => `${club} emailed ${pluralize(n, 'coach', 'coaches')} (${label}). This is the copy for the club's inbox.`,
  familyLead: (club: string, n: number, label: string) => `${club} emailed ${pluralize(n, 'family', 'families')} (${label}). This is the copy for the club's inbox.`,
};

// ── Groups, lines and names ───────────────────────────────────────────────────────────────────────────────────────────────

export const GROUP = {
  coachesAll: 'All coaches',
  coachesAllSub: 'Rep team staff and house-league coaches, each person once',
  repStaff: 'Rep coaches',
  repStaffSub: "Head coaches, assistants and managers of every rep team that isn't archived",
  repEveryone: 'Everyone on the staff',
  repHeadOnly: 'Head coaches only',
  repHeadLabel: 'Rep coaches · head coaches',
  league: 'House-league coaches',
  leagueLabel: (season: string, division?: string | null) => division ? `House-league coaches · ${season} · ${division}` : `House-league coaches · ${season}`,
  everyDivision: 'Every division',
  picked: 'Coaches you pick',
  pickedSub: 'Tick the people',
  pickNote: "For this email only. The pick isn't saved.",
  pickedLabel: (n: number) => `${pluralize(n, 'coach', 'coaches')} you picked`,
  /** A level's coaches (Team Structure Stage 2b): the window's row, its second line, the picker and the log's To. */
  levelCoaches: 'A level’s coaches',
  levelCoachesSub: 'Head coaches, assistants and managers of the level’s teams',
  levelPick: 'Level',
  /** A lead's fixed choice: "Select’s coaches". */
  levelCoachesOf: (level: string) => `${possessive(level)} coaches`,
  // dot-join-ok: who an email went to: the audience and its level (two items)
  levelLabel: (level: string) => `Coaches · ${level}`,
  /** A lead's window title: "Email Select’s coaches". */
  levelCoachesTitle: (level: string) => `Email ${possessive(level)} coaches`,
  boardAll: 'Everyone on the board',
  boardAllSub: 'Everyone on Organization › The board: owner, admins, league admins, league registrars and treasurer. People with an account only.',
  boardPicked: 'Board members you pick',
  boardPickedSub: 'Pick from the people on Organization › The board',
  boardLabel: 'The board',
  boardPickedLabel: (n: number) => `${pluralize(n, 'board member', 'board members')} you picked`,
  noCoachesYet: 'No coaches yet',
  seasonLabel: 'Season',
  divisionLabel: 'Division',
  count: (n: number) => ` · ${n}`,
};

export const LINES = {
  repTeam: (team: string, word: string) => `${team} · ${word}`,
  leagueTeam: (team: string, division: string | null) => division ? `House league · ${team}, ${division}` : `House league · ${team}`,
  invited: (team: string, word: string) => `${team} · ${word} (invitation not accepted)`,
  seat: (role: OrgRole) => ROLE_LABEL[role],
};

export const NAMELESS = {
  coach: 'A coach',
  /** A People email's person with no name on the record (Board Ready Stage 3). */
  person: 'A person with no name yet',
  boardMember: (role: OrgRole) => `A board member (${ROLE_LABEL[role].toLowerCase()})`,
};

// ── The windows (Session 3 renders them; the engine's responses carry the facts) ─────────────────────────────────────────

export const WINDOW = {
  coachStatement: (mode: ReplyMode, club: string, address: string) => mode === 'club'
    ? `Emails each coach you pick, one email each. Replies go to ${club} at ${address}.`
    : `Emails each coach you pick, one email each. Replies come to you at ${address}.`,
  coachStatementPhone: (mode: ReplyMode) => mode === 'club'
    ? 'Emails each coach you pick. Replies go to the club.' : 'Emails each coach you pick. Replies come to you.',
  boardStatement: (mode: ReplyMode, club: string, address: string) => mode === 'club'
    ? `Emails each board member you pick, from the club, one email each. Replies go to ${club} at ${address}.`
    : `Emails each board member you pick, from the club, one email each. Replies come to you at ${address}.`,
  familyStatementClub: "Sends one email to each family you choose, from the club, with the club's address to reply to. A family that opted out of club email is skipped.",
  replyClub: (club: string) => `Replies go to ${club}`,
  replyMe: 'Replies come to me',
  copyTick: (address: string) => `Send a copy to the club's inbox (${address})`,
  notToPromote: "Keep it to the club's own business. Don't use this to sell or promote anything, for you or for a sponsor.",
  /** The readers line, corrected per legal C7: it promises no names to a registrar. */
  readers: "The club's owner and admins can read this in Communications and see who it reached. League admins and registrars can read it too when it reaches house-league families or coaches.",
  /** ⚖ Club seats Stage 3, ruling 4 (owner 2026-12-21): under the family window's readers line when the email goes to every family. */
  readersEvery: 'Anyone with Website and announcements can read an every-family email there too, and sees how many families it reached, not who.',
  /** The sub of "Replies come to me" for a sender who holds Website and announcements: said BEFORE Send, in the drawing's words
   *  (docs/projects/active/CLUB_SEATS_STAGE3_DRAWING.html, "Email every family"). */
  replyMeSeen: (address: string) => `${address}, your own address, goes to every family who replies.`,
  boardReaders: "Everyone you send this to, and the club's owner and admins, can read it afterwards. Leave out a child's or a family's details unless everyone on the board should see them.",
  coachFoot: (n: number) => `${pluralize(n, 'coach gets', 'coaches get')} it.`,
  boardFoot: (n: number) => `${pluralize(n, 'board member gets', 'board members get')} it. You aren't counted.`,
  invitedCoaches: (m: number) => m === 1 ? "1 invited coach hasn't accepted yet and won't." : `${m} invited coaches haven't accepted yet and won't.`,
  invitedMembers: (m: number) => m === 1 ? "1 invited member hasn't accepted yet and won't." : `${m} invited members haven't accepted yet and won't.`,
  noAddressCoaches: (m: number) => m === 1 ? "1 coach has no email on file and won't get it." : `${m} coaches have no email on file and won't get it.`,

  // ── Session 3: the coach and board windows (coach drawing tabs 2–5 and 7; Stage 1 drawing tab 8) and the reply choice ──
  coachTitle: 'Email coaches',
  boardTitle: 'Email the board',
  /** The family season window's statement in club mode (the table's family row, said for a season). */
  familyStatementSeasonClub: (season: string) => `Sends one email to each family you choose in ${season}, from the club, with the club's address to reply to. A family that opted out of club email is skipped.`,
  /** The reply switch and the inbox tick (R2, R4): a small group under the message box, drawn from the shipped Who rows. */
  repliesLabel: 'Replies',
  copyTickSub: 'One copy to the club, not counted as someone it reached.',
  counting: 'Counting who this reaches…',
  countFailed: "We couldn't load who this would reach.",
  loadingEmail: 'Loading the email…' as const,
  /** "See the email" (level 2): the To line. */
  mailTo: (kind: WindowKind, n: number) => `${whoWord(kind, n)}, one email each`,
  /** Under the mail view's own "This is how it will arrive. Nothing has been sent." */
  mailNote: 'Each person’s first name is added for you, or “Hi,” when there is none.',
  mailFailed: "We couldn't load the email.",
  /** "See who gets it" (level 3): its head and the people it won't reach, last and dimmed, each with its reason. */
  // dot-join-ok: the list's head and its count (two items)
  whoHead: (kind: WindowKind, n: number) => `Who gets it · ${whoWord(kind, n)}`,
  wontInvited: "Won't get it: the invitation isn't accepted yet",
  wontNoEmail: (n: number) => n === 1 ? "1 person has no email on file and won't get it" : `${n} people have no email on file and won't get it`,
  lastSent: 'Last sent',
  /** `at` is the date as the screen writes it ("Nov 3"). */
  lastSentValue: (at: string, by: string | null, subject: string | null, n: number, kind: WindowKind) =>
    `${at}${by ? ` by ${by}` : ''}${subject ? ` · “${subject}”` : ''} · ${whoWord(kind, n)}`,
  /** The press: sent, and what it didn't reach. */
  sent: (kind: WindowKind, reached: number, of: number) => `Sent. Reached ${reached} of ${whoWord(kind, of)}.`,
  missed: (n: number, named: string | null) => named ? `${n} didn’t go: ${named}.` : `${pluralize(n, 'person', 'people')} didn’t get it.`,
  /** The pointer line (coach drawing tab 2): only while a tournament is running; tournament teams are not a coach group. */
  tournamentPointer: (tournament: string) => `Coaches of the teams in ${tournament} are emailed from the tournament.`,
  tournamentPointerLink: 'Open Communications',
  /** The one-off pick's box (owner 2026-12-15: the Email families team box, for names — a long list drawn out in the window
   *  pushed Subject and Message far below it). Empty, it asks; past three names, it counts. */
  pickBox: (kind: WindowKind) => kind === 'board' ? 'Choose board members' : kind === 'people' ? 'Choose people' : 'Choose coaches',
  pickBoxCount: (kind: WindowKind, n: number) => whoWord(kind, n),
  /** "Send again to these people": a pick opened with some of the people gone. */
  againDropped: (n: number) => n === 1 ? "1 person from that email can't be picked now." : `${n} people from that email can't be picked now.`,
  /** The recount's held foot, built by the server (`SAY.changed`); the window keeps the lime for the new number. */
  discardAsk: 'Close without sending? What you typed won’t be kept.',
};


// ── Refusals and states (the routes' error words) ────────────────────────────────────────────────────────────────────────

export const SAY = {
  failed: "That couldn't be sent. Try again.",
  notOffered: "You can't email this group.",
  noPlace: "Group email isn't open to you here.",
  needName: 'Add your name to your account before you send this. Emails from the club say who sent them.',
  needSubject: 'Add a subject.',
  needMessage: 'Write a message.',
  tooLong: 'The subject can be up to 200 characters and the message up to 5,000.',
  pickCoaches: 'Tick at least one coach.',
  pickMembers: 'Tick at least one board member.',
  pickSeason: 'Choose a season.',
  pickLevel: 'Choose a level.',
  seasonGone: "That season isn't under way any more, so its coaches can't be emailed from here. Nothing was sent.",
  nobodyCoaches: 'Nobody to send to. Pick a group with coaches.',
  nobodyBoard: 'Nobody else is on the board yet, so there is nobody to send this to.',
  noSenderAddress: "Your account has no email address a reply could reach, so this can't be sent.",
  noClubContact: "The club has no contact email on its public site, so replies can't go to the club. Choose “Replies come to me”, or add the address on the public site.",
  bothPaths: 'Families and coaches are emailed from their own windows. Send this to one group at a time.',
  justSent: 'An email to this group was sent a moment ago or is still going out. Check Last sent before you send another.',
  lostRight: 'You can no longer send this. Nothing was sent.',
  notDelivered: "It wasn't sent: the mail service didn't accept it for anyone. Try again in a few minutes.",
  /** The recount (coach ask 11): nothing is sent when anyone was added or taken off, even at the same total. */
  changed: (kind: ColleagueKind, now: number, before: number, changes: string | null) => {
    const who = whoWord(kind, now);
    const lead = 'Who this reaches changed while you were writing.';
    const tail = 'Nothing was sent. Check it and send again.';
    if (!changes) return `${lead} It now goes to ${who}. See who gets it. ${tail}`;
    return now === before
      ? `${lead} It still goes to ${who}, but ${changes}. ${tail}`
      : `${lead} It now goes to ${who}: ${changes}. ${tail}`;
  },
  added: (name: string) => `${name} was added`,
  takenOff: (name: string) => `${name} was taken off`,
  notStopped: "This email isn't stopped, so there's nobody to send it to again.",
  wordsGone: "Its words were deleted 12 months after it was sent, so it can't be sent again.",
  namesGone: "Who it went to was deleted 24 months after it was sent, so it can't be sent to the same people again.",
  finishWho: (kind: ColleagueKind, sender: string | null) => kind === 'board'
    ? `${sender ?? 'The sender'}, the owner or an admin can send it to the ones it missed.`
    : `${sender ?? 'The sender'} or an admin can send it to the ones it missed.`,
  /** Finish rule 1: the pick reached people this seat cannot see, so it cannot finish it for them. */
  finishHidden: (kind: ColleagueKind, sender: string | null) =>
    `It missed people outside the groups you send to, so you can't finish it. ${kind === 'board'
      ? `${sender ?? 'The sender'}, the owner or an admin can send it to the ones it missed.`
      : `${sender ?? 'The sender'} or an admin can send it to the ones it missed.`}`,
  /** Finish rule 3: "Replies come to me" promises a reply reaches the sender, and they are no longer in the club. */
  senderGone: (sender: string | null) =>
    `${sender ?? 'The sender'} isn't an active member of the club any more, and this email says replies reach them, so it can't be sent to the ones it missed. Send it again to the same people yourself, and untick anyone who already has it.`,
  notFound: 'Not found',
};

// ── The record ───────────────────────────────────────────────────────────────────────────────────────────────────────────

export const RECORD = {
  /** ⚖ Club seats Stage 3, ruling 4 (owner 2026-12-21): the unreached row for a reader who may not see names (the website's holder,
   *  a level lead), in the drawing's words (docs/projects/active/CLUB_SEATS_STAGE3_DRAWING.html, "Email every family"). */
  didntReach: 'Didn’t reach',
  didntReachCount: (n: number) => (n === 1 ? '1 family' : `${n} families`),
  didntReachWhy: 'Their address bounced or was refused.',
  adminCanSee: 'An Admin can see who it missed and fix their addresses.',
  note: "Sent means the mail service accepted it. It can't tell whether it was read. People are named as they were when it went.",
  outsideRep: (n: number) => pluralize(n, 'rep coach', 'rep coaches'),
  outsideRepSub: 'Names are shown only to people who send to rep coaches',
  copySent: "A copy went to the club's inbox.",
  copyFailed: "A copy to the club's inbox didn't go.",
  copyListed: "The club's inbox was already on the list.",
  repliesWent: (to: string) => `Replies went to ${to}`,
  wordsCleared: 'The subject and message were deleted 12 months after it was sent.',
  namesCleared: 'Who it went to was deleted 24 months after it was sent.',
  sendAgain: 'Send again to these people',
  /** The coach and board record (coach drawing tab 6; Stage 1 drawing tabs 3 and 8). */
  whoWent: (n: number) => `Who it went to · ${n}`,
  statusSent: 'Sent',
  statusFailed: 'Didn’t go',
  statusPending: 'Not sent',
  statusSending: 'Sending…',
  finish: (n: number) => `Send to the ${n} it missed`,
  finishHint: (n: number) => `Sends the same email to the ${pluralize(n, 'person', 'people')} it missed, and nobody else.`,
  finishing: 'Sending…',
  /** A stopped email whose every person already has it (only the last mark failed): closing it sends nothing. */
  finishNone: 'Mark it finished',
  finishNoneHint: 'Everyone it was sent to already has it. Marking it finished sends nothing.',
  finishedNone: 'Marked as finished. Nothing was sent.',
  /** The finish got no answer (a timeout or a dropped connection): it may still be going, so it never reads as "couldn't load". */
  finishUnsure: "We couldn't confirm how it went. It may still be sending. Check this email in a few minutes before you try again.",
  /** Opening a stopped email's people to send again failed: nothing was sent. */
  againFailed: "We couldn't open it to send again. Nothing was sent. Try again.",
  finished: (reached: number, failed: number) => failed > 0
    ? `Sent to ${reached} it missed. ${pluralize(failed, 'person', 'people')} still didn’t get it.`
    : `Sent to the ${reached} it missed.`,
  othersFailed: (n: number) => `${n} didn’t go`,
};

// ── The place: Communications (Stage 1, Session 2; drawing tabs 1, 3, 4, 5). Close runs ONE /marketing pass over it. ────

export const PLACE = {
  name: 'Communications',
  /** The list's count, the toolbar's one count wording (owner 2026-11-20): "7 emails", "2 of 7 emails" while filtered. */
  countOne: 'email',
  countMany: 'emails',
  emptyTitle: 'No emails yet',
  emptyBody: 'Emails the club sends to families and coaches are listed here, with who they reached.',
  loading: 'Loading emails…' as const,
  loadFailed: 'We couldn’t load the emails.',
  tryAgain: 'Try again',
  showMore: 'Show more',
  /** The Filter (ask 8; owner 2026-11-20: the toolbar's Filter button, ticks): Sent to (Families · Coaches · The board)
   *  and Season (each season emailed). */
  filter: 'Filter',
  filterOn: (n: number) => `${n} on`,
  filterClear: 'Clear filter',
  filterWho: 'Sent to',
  filterFamilies: 'Families',
  filterCoaches: 'Coaches',
  filterBoard: 'The board',
  /** People's "Email everyone who needs a document" (Board Ready Stage 3): the place it was sent from. */
  filterPeople: 'People',
  filterSeason: 'Season',
  noMatch: 'No emails match this filter.',
  /** New email (asks 1, 10): with one choice the button names it; with more, the create menu. */
  newEmail: 'New email',
  emailFamilies: 'Email families',
  toFamilies: 'To families',
  toFamiliesSub: 'Every family, rep teams, a season or a list',
  /** The same choice for a sender who holds Website and announcements: "Every family" is all their window offers. */
  toFamiliesSubEvery: 'Every family',
  /** The other two choices (drawing tab 2), each with the second line for this seat. */
  emailCoaches: 'Email coaches',
  toCoaches: 'To coaches',
  toCoachesSub: 'All coaches, or the ones you choose',
  toCoachesSubLeague: 'House-league coaches',
  /** A level lead's two choices per level (Team Structure Stage 2b): "Select’s families", "Select’s coaches". */
  toLevelFamilies: (level: string) => `${possessive(level)} families`,
  toLevelFamiliesSub: 'Families on the level’s teams this season',
  toLevelCoaches: GROUP.levelCoachesOf,
  toLevelCoachesSub: 'Coaches of the level’s teams',
  emailBoard: 'Email the board',
  toBoard: 'To the board',
  toBoardSub: 'Everyone on the board, or the ones you choose',
  /** A seat whose only choice is the board (the treasurer, tab 8): its empty list. */
  emptyBoardTitle: 'No board emails yet',
  emptyBoardBody: "Emails you send to the club's board are listed here, with who they reached.",
  /** The small line above a window's title when opened here (ask 9; a season's window keeps the season's name). */
  eyebrow: 'Communications',
  /** The member window's one line for the switch (tab 4, ask 5). */
  switchLine: 'Writes group email and reads what was sent. If it’s off, they can’t write a group email from any screen. Practice reminders and team-change notices still go from the house-league screens, and board email sent to them still arrives.',
  /** The "not yours" screen's middle sentence (tab 4). */
  notYoursWhat: 'It’s where the club’s emails to families and coaches are written, and what was sent.',
};
