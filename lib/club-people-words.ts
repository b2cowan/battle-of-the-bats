/**
 * THE CLUB'S PEOPLE — every word the place shows (Board Ready Stage 3, Session 1: the list, a person's roles, adding people,
 * Duplicates, the import). Drawn in docs/projects/active/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_DRAWINGS.html tabs 1–3, 8 and 9;
 * the words record docs/agents/brand/BOARD_READY_STAGE3_PEOPLE_WORDS.md wins where it changes the drawing ("Where", not
 * "From"; "Not the same person" / "Join as one person"; the Add a person hint). The lines the drawing did not word were settled
 * by the /marketing pass of 2026-12-09. "People who help run the club", never "volunteers" or "adults". The place is "People", never
 * "Volunteers" (that is a member seat's label). Pure and client-safe.
 */
import { formatStoredDate } from './timezone';
import { possessive } from './utils';

export const PEOPLE_WORDS = {
  place: 'People',
  loading: 'Loading people…',
  tabs: { people: 'People', duplicates: 'Duplicates' },

  // ── The People tab (tab 2) ──
  list: {
    colName: 'Name',
    colRole: 'Role',
    roleFilter: 'Role',
    everyone: 'Everyone',
    search: 'Search people',
    add: 'Add a person',
    tools: 'Tools',
    importDoor: 'Add people from a file',
    notHelping: 'Not helping now',
    invited: 'Invited',
    // A search or a Role filter that finds no one (the club itself is never empty: the owner is always listed).
    noneFound: 'No one matches.',
    empty: 'No one yet. Everyone with a board role, a rep team seat or a house-league team is listed here automatically.',
    loadFailed: 'People didn’t load. Try again.',
  },

  // ── Where a role comes from (the Roles card's "Where" column; words record: "From" → "Where") ──
  where: {
    member: 'Members',
    rep: 'Rep teams',
    league: 'House league',
    addedBy: (name: string | null) => (name ? `Added by ${name}` : 'Added by the club'),
  },
  current: 'Current',

  // ── A person's page (tab 3, tab 9) ──
  person: {
    roles: 'Roles',
    addRole: 'Add a role',
    colRole: 'Role',
    colTeam: 'Team',
    colSeason: 'Season',
    colWhere: 'Where',
    colEnded: 'Ended',
    notHelpingSince: (date: string) => `Not helping now since ${formatStoredDate(date)}.`,
    // A person the club added who holds no role (every role ended before any was recorded).
    noRoles: 'No roles.',
    notFound: 'This person isn’t in People.',
  },

  // ── Add a person (tab 2; tab 9 when the email is already listed) ──
  add: {
    title: 'Add a person',
    first: 'First name',
    last: 'Last name',
    email: 'Email',
    emailHint: 'Reminders go to this address. For anyone under 18, use a parent’s email.',
    role: 'Role',
    where: 'Where',
    nowhere: 'Not a team',
    ends: 'Ends',
    endsWithSeason: (season: string) => `With the ${season} house-league season`,
    endsWhenEnded: 'When the club ends it',
    newRole: '＋ New role',
    newRoleName: 'New role',
    pickRole: 'Choose a role',
    submit: 'Add the person',
    already: (name: string, roles: string) => `${name} is already in People${roles ? ` as ${roles}` : ''}. The role you pick is added to ${possessive(firstWord(name))} row.`,
    addToRow: (name: string) => `Add the role to ${firstWord(name)}`,
    // Refusals.
    needName: 'Enter a first and last name.',
    needEmail: 'Enter an email address.',
    badEmail: 'That email address doesn’t look right.',
    needRole: 'Choose a role.',
    roleTaken: 'That role already exists. Choose it from the list.',
    saveFailed: 'That didn’t save. Try again.',
    added: (name: string) => `${name} is in People.`,
    roleAdded: (name: string) => `Role added to ${name}.`,
  },

  // ── Add a role for someone already listed (tab 9) ──
  addRole: {
    title: (name: string) => `Add a role for ${name}`,
    submit: 'Add the role',
  },

  // ── A role the club added (tab 3, "Sam Liu's Bench helper") ──
  roleRecord: {
    sub: (person: string, by: string | null, on: string) => `${person}, added by ${by ?? 'the club'} on ${formatStoredDate(on)}`,
    end: 'End this role',
    // The end confirm.
    endTitle: (role: string) => `End ${role}?`,
    endBody: (person: string, role: string) => `${person} stops being listed as ${role}. The role stays on ${possessive(firstWord(person))} page as ended.`,
    endDone: (role: string) => `${role} ended.`,
    ended: (date: string) => `Ended ${formatStoredDate(date)}`,
  },

  // ── Duplicates (tab 2; words record: "Not the same person" / "Join as one person") ──
  duplicates: {
    question: 'Are these the same person?',
    questionBody: 'Their names are close. Nothing changes until you answer.',
    email: 'Email',
    role: 'Role',
    notSame: 'Not the same person',
    join: 'Join as one person',
    // The outcome lines and the empty tab.
    joined: (a: string, b: string) => `Joined ${a} and ${b}.`,
    keptApart: 'Kept apart. You won’t be asked about these two again.',
    undo: 'Undo',
    undone: 'Undone. They are two people again.',
    none: 'Nothing to review. When two people have close names, they’re listed here.',
    changed: 'Someone answered this already. The list has been refreshed.',
    sameRow: (a: string, b: string) => `${a} and ${b}`,
    samePrompt: 'Same person?',
  },

  // ── Add people from a file (tab 2's note: First name, Last name, Email, Role and Team; check, then add) ──
  import: {
    title: 'Add people from a file',
    intro: 'A spreadsheet with the columns First name, Last name, Email, Role and Team. Team can be left empty.',
    choose: 'Choose a file',
    kinds: 'CSV or Excel',
    check: 'Check',
    checking: 'Checking…',
    colName: 'Name',
    colEmail: 'Email',
    colRole: 'Role',
    colTeam: 'Team',
    colResult: 'Check',
    ready: 'Ready',
    joins: (name: string) => `Added to ${possessive(name)} row`,
    newRole: 'New role',
    problems: {
      no_email: 'Needs an email',
      bad_email: 'Email doesn’t look right',
      no_name: 'Needs a first and last name',
      no_role: 'Needs a role',
      no_team: (team: string) => `No team called ${team}`,
      twice: 'Already earlier in the file',
    },
    readyLine: (ready: number, held: number) =>
      `${ready} ${ready === 1 ? 'person is' : 'people are'} ready to add.${held ? ` ${held} ${held === 1 ? 'row is' : 'rows are'} held and won’t be added.` : ''}`,
    add: (n: number) => `Add ${n} ${n === 1 ? 'person' : 'people'}`,
    back: 'Choose another file',
    done: (n: number) => `${n} ${n === 1 ? 'person' : 'people'} added.`,
    unreadable: 'That file couldn’t be read. Save it as CSV or Excel and try again.',
    noRows: 'That file has no rows.',
    tooMany: 'That file has more than 500 rows. Split it and add each part.',
  },

  // ── Manage member (tab 1, ruling 2) ──
  member: {
    filesRow: 'Open saved files',
    // The limited member's row, the shape of Families' and Sponsorships'.
    limitedRow: 'Can’t be given to a member limited to some teams: People lists everyone who helps run the whole club.',
    limitedRefusal: 'People can’t be given to a member limited to some teams, because it lists everyone who helps run the whole club. Remove the team limit first.',
  },

  say: {
    noPlace: 'You don’t have access to People.',
    gone: 'That person isn’t in People any more.',
    placeGone: 'That place isn’t offered any more. Choose another.',
    roleEnded: 'That role has ended, so it can’t be changed.',
  },
} as const;

/** "Jordan Patel" → "Jordan" (the drawing's "Jordan's row", "Add the role to Jordan"). */
export function firstWord(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}
