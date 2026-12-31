/**
 * REP TEAMS' OWN WORDS (Club seats Stage 5, Session 5B; names 9, 10 and 11, asks 3 to 6, owner 2026-12-30). The tab names,
 * the "Waiting on you" band, the Add a team menu, an invite waiting for a yes, and the Setup tab. Pure and client-safe:
 * the screens, the bar's tabs and the tests read this one file.
 */
import { STAFF_KIND_COPY, type StaffKind } from './coach-capabilities';
import { BRING_IN_PAGE_TITLE } from './rep-teams-titles';
import { possessive } from './utils';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const REP_TEAMS_WORDS = {
  // ── The band at the top of Teams (ask 3). ⚖ It never shows an email address. ──
  waiting: 'Waiting on you',
  /** "A team treasurer’s invite needs your approval" */
  inviteWaits: (kind: StaffKind | null) => {
    const name = lowerFirst(STAFF_KIND_COPY[kind ?? 'assistant'].name);
    return `${/^[aeiou]/.test(name) ? 'An' : 'A'} ${possessive(name)} invite needs your approval`;
  },
  moveWaits: (coach: string | null) => `${coach ?? 'Its coach'} wants to bring this team into the club`,
  /** A team whose name could not be read. */
  aTeam: 'A team',
  waitingFailed: 'We couldn’t check what’s waiting on you. Refresh to try again.',

  // ── Add a team (name 11, asks 4 and 5) ──
  add: 'Add a team',
  startNew: 'Start a new team',
  startNewSub: 'You name it and set up its first season.',
  bringIn: BRING_IN_PAGE_TITLE,
  /** ⚖ "Its history comes with it" only while Club is on sale (ruling (c), 2026-11-19). Never a refund. */
  bringInSub: (clubOpen: boolean) => `For a coach already using their own Coaches Portal.${clubOpen ? ' Its history comes with it.' : ''}`,

  allStaffLink: 'See all team staff in People',

  // ── An invite waiting for the club, on the team's Coaches page (name 10) ──
  waitingChip: 'Waiting',
  notEmailedYet: 'Not emailed until you approve.',
  waitsForClub: 'Waiting for the club’s approval.',
  approve: 'Approve',
  approving: 'Approving…',
  approved: (email: string) => `Approved. The invitation is on its way to ${email}, and the link works for 7 days.`,
  approveFailed: 'The invitation could not be approved. Please try again.',
  decline: 'Decline',
  declining: 'Declining…',
  declineTitle: (email: string) => `Decline the invite for ${email}?`,
  declineBody: (inviter: string | null) => `Nothing has been emailed to them, and nothing will be. ${inviter ?? 'The head coach'} can invite them again.`,
  declined: (email: string) => `The invite for ${email} is declined. Nothing was sent.`,
  declineFailed: 'The invite could not be declined. Please try again.',

  // ── Setup (ask 3) ──
  setupPage: 'Setup',
  setupLoading: 'Loading the rep teams settings…',
  setupFailed: 'We couldn’t load these settings.',
  on: 'On',
  off: 'Off',
  approveNew: 'Approve new team staff',
  approveNewSub: 'A head coach’s invite waits for a yes before it’s emailed',
  approveNewHint: 'On: when a head coach invites an assistant coach, manager, treasurer or helper, it waits on that team’s Coaches page for a yes from the owner, an admin or whoever runs that team’s level. Off: the invite is emailed straight away.',
  shareBooks: 'Share opponent books',
  shareBooksSub: 'Teams that share can read each other’s notes on opponents',
  shareBooksHint: 'On: each head coach can choose to share their team’s opponent book with your club’s other sharing teams. A coach reads the others’ books only while sharing their own, and no team can change another team’s notes. Nothing is shared until a head coach turns it on, and nothing leaves your club.',
  setupReadOnly: 'The club’s owner and admins change this.',
  edit: 'Edit',
  done: 'Done',
  saveFailed: 'Couldn’t save this. Please try again.',
} as const;
