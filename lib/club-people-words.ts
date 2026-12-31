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
import type { FileClock } from './club-people-documents';

export const PEOPLE_WORDS = {
  place: 'People',
  loading: 'Loading people…',
  tabs: { people: 'People', documents: 'Documents', 'document-types': 'Document types', duplicates: 'Duplicates', setup: 'Setup' },

  // ── Document types (Session 2, tab 4; rulings 4 and 5; words record: "Lasts", "Needed by", "On file", "Retire this type") ──
  types: {
    colName: 'Document',
    colLasts: 'Lasts',
    colNeededBy: 'Needed by',
    colOnFile: 'On file',
    add: 'Add a document type',
    emptyTitle: 'No document types yet',
    empty: 'Add each document your club keeps for the people who help, such as a screening check or a first-aid certificate, with how long it lasts and who needs it.',
    loadFailed: 'Document types didn’t load. Try again.',
    lasts: (months: number | null) => (months == null ? 'Never expires' : months === 1 ? '1 month' : `${months} months`),
    nobody: 'No one yet',
    retiredBand: 'Retired',
    // The window.
    addTitle: 'Add a document type',
    name: 'Name',
    lastsLabel: 'Lasts',
    // Lasts is the portal's switch: Set time | Never expires, the months box beside it only while Set time is on.
    lastsSet: 'Set time',
    lastsNever: 'Never expires',
    monthsAfter: 'months after it’s received',
    monthsLabel: 'Number of months',
    // Needed by is one framed list in two bands, a count of people at each row's end.
    bandSeats: 'Roles and groups',
    bandRoles: 'Your club’s roles',
    peopleCaption: 'People',
    noOneCount: 'No one',
    alreadyIncluded: (label: string) => `Already included in ${label}`,
    neededBy: 'Needed by',
    neededByGroups: {
      'group:coaches': { label: 'Every coach', hint: 'Rep team staff and house-league coaches' },
      'seat:head_coach': { label: 'Head coaches', hint: 'Rep team head coaches only' },
      'group:board': { label: 'The board', hint: 'Owner, admins, league admin, registrar, treasurer' },
      'seat:staff': { label: 'Staff', hint: 'Members with the Staff role, such as a VP limited to rep teams' },
      'seat:official': { label: 'Volunteer', hint: '' },
      // Board Ready Stage 7 C12d: a camp's two groups, set apart from each other.
      'group:camp_instructors': { label: 'Camp instructors', hint: 'Instructors on a camp or clinic' },
      'group:camp_helpers': { label: 'Camp helpers', hint: 'Helpers on a camp or clinic, any age' },
    } as Record<string, { label: string; hint: string }>,
    submit: 'Add document type',
    // The foot says what the type does before it is added.
    foot: (n: number) => (n === 0 ? 'No one needs it yet. You can still add it.' : n === 1 ? '1 person will need it.' : `${n} people will need it.`),
    added: (name: string) => `${name} added.`,
    // A type's record.
    onFile: (n: number) => `${n} on file`,
    lastsHint: (onFile: number) => `Applies to documents added from now on.${onFile > 0 ? ` The ${onFile} on file keep their dates.` : ''}`,
    nudge: (needNow: number, missing: number) => {
      if (needNow === 0) return '';
      const who = needNow === 1 ? '1 more person now needs it' : `${needNow} more people now need it`;
      if (missing === 0) return `${who}. They already hold one.`;
      if (missing === needNow) return needNow === 1 ? '1 more person now needs it and is Missing.' : `${needNow} more people now need it and are Missing.`;
      return `${who}. ${missing} ${missing === 1 ? 'is' : 'are'} Missing.`;
    },
    undo: 'Undo',
    retire: 'Retire this type',
    retireTitle: (name: string) => `Retire ${name}?`,
    retireBody: (onFile: number) => `No one is needed to hold it any more, and it leaves the list you add documents from.${onFile > 0 ? ` The ${onFile} on file stay on people’s pages.` : ''}`,
    retired: (name: string) => `${name} retired.`,
    useAgain: 'Use this type again',
    usedAgain: (name: string) => `${name} is in use again.`,
    retiredNote: 'Retired. No one is needed to hold it. Use it again to change it.',
    // Refusals.
    needName: 'Enter a name for the document.',
    badLasts: 'Enter a whole number of months, from 1 to 600.',
    taken: 'You already have a document type with that name.',
    isRetired: 'That type is retired. Use it again to change it.',
    gone: 'That document type isn’t there any more.',
  },

  // ── A person's documents (Session 2, tab 3; rulings 5, 6, 17, 18; words record: Saved / No file, Add a renewal,
  //    Themselves, Received before Expires, "Up to date"). The add-file notice is /legal's words, exactly. ──
  docs: {
    title: 'Documents',
    add: 'Add a document',
    addTitle: (name: string) => `Add a document for ${name}`,
    colDocument: 'Document',
    colNeededFor: 'Needed for',
    colStatus: 'Status',
    colReceived: 'Received',
    colExpires: 'Expires',
    colFile: 'File',
    colRecordedBy: 'Recorded by',
    colRecordedOn: 'Recorded on',
    never: 'Never',
    none: '—',
    fileSaved: 'Saved',
    fileNone: 'No file',
    themselves: 'Themselves',
    empty: 'No documents are needed for this person yet.',
    emptyHint: 'Add one a document type needs, or any document you keep for them.',
    noTypes: 'Your club has no document types yet. Add one on the Document types tab, then record it here.',
    earlier: 'Earlier copies',
    earlierFile: (date: string) => `File is deleted on ${formatStoredDate(date)}`,
    // The add window.
    document: 'Document',
    pickDocument: 'Choose a document',
    file: 'File',
    chooseFile: 'Choose a file',
    dropIt: 'or drop it here',
    fileHint: 'PDF, JPEG, PNG or Word, up to 10 MB. Leave it empty to record the document without keeping a copy.',
    removeFile: 'Remove the file',
    received: 'Received',
    expires: 'Expires',
    expiresNever: 'Never expires',
    expiresFromType: (months: number | null) => (months == null ? 'This type never expires.' : `${months} ${months === 1 ? 'month' : 'months'} after it’s received, as set for this type.`),
    submit: 'Add document',
    // /legal's add-file notice, word for word ("and {Name} when signed in": /legal re-check 2026-12-14, since "Your documents").
    // {Name} is the person's first name; the clock is the club's own setting.
    // Club seats Stage 2C (ruling 8): the clock is set in People › Setup, named only to someone who can open it (`setsClock`);
    // anyone else reads who sets it.
    notice: (name: string, clock: FileClock, setsClock = true) =>
      `${name} should know the club keeps this file. Only people you give document access to, and ${name} when signed in, can open it, and each time it is opened FieldLogicHQ records who and when. ${
        clock === 'until_deleted' ? 'It stays until you delete it.'
          : `It is deleted ${clock === 'when_stopped' ? '30 days' : `${clock === '12_months' ? '12' : '36'} months`} after ${name} stops helping the club, ${
            setsClock ? 'unless you change that in People › Setup.' : 'unless the club’s owner or an admin changes that.'}`
      } You can delete it yourself at any time.`,
    // A renewal.
    renewalTitle: (name: string, type: string) => `${possessive(name)} new ${type}`,
    renewalSub: (expired: boolean, date: string | null) => (date == null ? 'The current one never expires.' : `The current one ${expired ? 'expired' : 'expires'} on ${formatStoredDate(date)}.`),
    renewalNudge: (name: string) => `The earlier copy is deleted in 30 days and can’t be restored. Its dates stay on ${possessive(name)} page.`,
    renewalAdd: 'Add a renewal',
    renewed: (type: string) => `${type} renewed.`,
    added: (type: string) => `${type} added.`,
    // The record.
    status: 'Status',
    recordedOn: (name: string | null, date: string) => (name ? `${name}, ${formatStoredDate(date)}` : formatStoredDate(date)),
    openFile: 'Open the file',
    fileKept: 'A file is kept.',
    deleteFile: 'Delete the file',
    deleteFileTitle: 'Delete the file?',
    deleteFileBody: 'The document’s dates stay. The file can’t be brought back, because there is no backup of it.',
    deleteDocument: 'Delete this document',
    // Owner call 5 widened 2026-12-15: deleting a saved file, or a document that holds one, needs Open saved files.
    deleteNeedsFiles: 'Deleting a saved file needs the Open saved files switch. Ask an owner or admin.',
    deleteDocumentTitle: (type: string) => `Delete ${type}?`,
    deleteDocumentBody: 'The document and its file are deleted. They can’t be brought back, because there is no backup of the file.',
    fileDeleted: 'File deleted.',
    documentDeleted: (type: string) => `${type} deleted.`,
    removalFailed: (n: number) => `${n} ${n === 1 ? 'file' : 'files'} couldn’t be removed yet. It stays listed for removal and is tried again.`,
    // Refusals.
    needDocument: 'Choose a document.',
    badReceived: 'Enter the date it was received.',
    badExpires: 'Enter the date it expires, or choose Never expires.',
    expiresBefore: 'It can’t expire before it was received.',
    fileBig: (mb: string) => `That file is ${mb} MB. The limit is 10 MB.`,
    fileOver: 'That file is over 10 MB. The limit is 10 MB.',
    fileType: 'That file type isn’t allowed. Use a PDF, JPEG, PNG or Word file.',
    typeRetired: 'That document type is retired. Use it again on the Document types tab first.',
    docGone: 'That document isn’t there any more.',
    openFailed: 'The file didn’t open. Try again.',
    notRecorded: 'The file wasn’t opened, because the club’s Audit log couldn’t record it. Try again.',
    loadFailed: 'Documents didn’t load. Try again.',
    exportUnrecorded: 'The list wasn’t exported, because the club’s Audit log couldn’t record it. Try again.',
  },

  // ── People › Setup › People and documents (Session 2; ruling 7; moved from Settings in Club seats Stage 2C) ──
  settings: {
    title: 'People and documents',
    /** The Setup row (Club seats Stage 2C, the drawing's People tab): its caption, and its one-fact answer. */
    caption: 'When a document is due soon, reminders, and how long saved files are kept',
    answer: (days: number) => `Due soon ${days} days before it expires`,
    // dot-join-ok: a window eyebrow names its place in two parts, as every kit window does
    eyebrow: 'People · Setup',
    edit: 'Edit People and documents',
    done: 'Done editing People and documents',
    remindersOn: 'On',
    remindersOff: 'Off',
    remindersRead: 'Email each person when a document becomes Due soon and on the day it expires.',
    loading: 'Loading the setup…',
    answerFailed: 'Didn’t load',
    dueSoonLabel: 'Due soon',
    dueSoonHint: 'A document shows as Due soon this many days before it expires.',
    dueSoon: (days: number) => `${days} days before it expires`,
    remindersLabel: 'Send reminders',
    remindersHint: 'Email each person when a document becomes Due soon and on the day it expires. Nothing is sent if the date has already passed when the document is recorded. You can turn reminders off for one person on their page.',
    clockLabel: 'Keep saved files',
    clockHint: 'How long a saved file is kept once the person has stopped helping the club. A shorter wait applies to everyone who has already stopped helping that long: their files are deleted at the next morning run. You can delete a file yourself at any time.',
    clock: { when_stopped: '30 days after they stop helping', '12_months': '12 months after they stop', '36_months': '36 months after they stop', until_deleted: 'Until I delete the files' },
    ownerAdmin: 'The club’s owner and admins change these.',
    saved: 'Saved',
    saveFailed: 'That didn’t save. Try again.',
    loadFailed: 'These settings didn’t load. Refresh the page to try again.',
  },

  // ── The Documents tab (tab 3; ruling 8): who is Missing, Expired, Due soon, Up to date ──
  board: {
    colPerson: 'Person',
    colDocument: 'Document',
    colStatus: 'Status',
    colExpires: 'Expires',
    colReceived: 'Received',
    colRole: 'Role',
    group: 'Group',
    search: 'Search documents',
    export: 'Export',
    exportFile: 'missing-documents',
    allClear: 'No one is missing a document.',
    noRows: 'No one needs a document yet. Add a document type and say who needs it on the Document types tab.',
    noneFound: 'No document matches.',
    foldUpToDate: 'Up to date',
    dueNote: (days: number) => `Due soon means it expires within ${days} days.`,
    missingWord: 'Missing',
    earlierWord: 'Replaced by a newer one',
    heldNoDocs: 'No documents are recorded.',
    heldFoot: 'This page lists what is recorded. The saved files themselves are not shown here; they can be opened from the person’s page by those allowed to open them.',
    loadFailed: 'Documents didn’t load. Try again.',
    exportFailed: 'The list wasn’t exported. Try again.',
  },

  // ── The People tab (tab 2) ──
  list: {
    colName: 'Name',
    colRole: 'Role',
    roleFilter: 'Role',
    everyone: 'Everyone',
    /** Everyone with a role on a rep team, whatever it is (Club seats 5B: the Assistant coaches tab's list went here). */
    allTeamStaff: 'All team staff',
    search: 'Search people',
    add: 'Add a person',
    tools: 'Tools',
    importDoor: 'Add people from a file',
    notHelping: 'Not helping now',
    invited: 'Invited',
    // A search or a Role filter that finds no one (the club itself is never empty: the owner is always listed).
    noneFound: 'No one matches.',
    empty: 'No one yet. Everyone with a board role, a role on a rep team or a house-league team is listed here automatically.',
    loadFailed: 'People didn’t load. Try again.',
  },

  // ── Where a role comes from (the Roles card's "Where" column; words record: "From" → "Where") ──
  where: {
    member: 'The board',
    rep: 'Rep teams',
    league: 'House league',
    addedBy: (name: string | null) => (name ? `Added by ${name}` : 'Added by the club'),
  },
  current: 'Current',

  // ── A person's page (tab 3, tab 9) ──
  person: {
    under18Label: 'Under 18',
    markedUnder18: 'Marked under 18.',
    unmarkedUnder18: 'Saved their own email.',
    under18Hint: 'Not matched with anyone by email, and no sign-in. FieldLogicHQ sends nothing to their parent’s email.',
    parentEmailLine: (email: string) => `Parent’s email: ${email}`,
    ownEmail: 'Their own email',
    ownEmailHint: 'They are 18 now. Enter the address they sign in and get reminders with.',
    saveOwnEmail: 'Save',
    cancelOwnEmail: 'Cancel',
    noReminders: 'No reminders: nothing is emailed to a person under 18.',
    nobodyToRemind: 'Under 18, nobody to remind',
    hasAccount: 'This person has an account, so they can’t be marked under 18. Add them again as a new person.',
    fromSeat: 'This person came from a member, team or invitation, so they can’t be marked under 18. Add them again as a new person.',
    emailTaken: 'That address already belongs to someone in People.',
    hasJoined: 'Another person was joined into this one, so they can’t be marked under 18. Undo that join first.',
    changedMeanwhile: 'That person changed while you were looking. The page has been refreshed.',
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
    // What the club holds about them (a printable page) and Delete (ruling 9; /legal's confirm text, word for word).
    held: (name: string) => `What the club holds about ${name}`,
    heldHint: 'A page to print or save as a PDF. It lists the record and the documents, never the files themselves.',
    deleteDoor: 'Delete this person',
    deleteTitle: (name: string) => `Delete ${name}?`,
    // /legal reviewed the promise (the files have no backup, so it is permanent); owner reworded it 2026-12-14 to read naturally.
    deleteBody: (name: string) => `Deletes ${possessive(name)} record and files for good. We keep no backup copy of the files, so this can’t be undone.`,
    deleteButton: 'Delete',
    done: 'Done',
    deleted: (name: string) => `${name} deleted.`,
    // Refused while a role is live: it names where each one ends.
    // Owner call 5 of walk §675 (2026-12-15): deleting a person deletes their files, so it needs Open saved files too.
    deleteNeedsFiles: 'Deleting a person also deletes their saved files, so it needs the Open saved files switch. Ask an owner or admin.',
    deleteBlocked: (name: string, ends: string[]) => `${name} still holds ${ends.length === 1 ? 'a role' : 'roles'}: ${ends.join('; ')}. End ${ends.length === 1 ? 'it' : 'them'} first, then delete the person.`,
    endsIn: (role: string, where: string) => `${role} (ends in ${where})`,
    endsHere: (role: string) => `${role} (end it on this page)`,
    heldUnrecorded: 'The page wasn’t made, because the club’s Audit log couldn’t record it. Try again.',
    deleteUnrecorded: 'Nothing was deleted, because the club’s Audit log couldn’t record it. Try again.',
    removalLeft: (n: number) => `${n} ${n === 1 ? 'file' : 'files'} couldn’t be removed yet. ${n === 1 ? 'It stays' : 'They stay'} listed for removal and ${n === 1 ? 'is' : 'are'} tried again.`,
  },

  // ── Add a person (tab 2; tab 9 when the email is already listed) ──
  add: {
    title: 'Add a person',
    first: 'First name',
    last: 'Last name',
    email: 'Email',
    emailHint: 'Reminders go to this address.',
    under18: 'Under 18',
    under18Hint: 'They aren’t matched with anyone by email, and they get no sign-in.',
    parentEmail: 'Parent’s email (optional)',
    parentEmailHint: 'Kept with their record. FieldLogicHQ doesn’t send anything to it.',
    role: 'Role',
    where: 'Where',
    nowhere: 'Not a team',
    ends: 'Ends',
    endsWithSeason: (season: string) => `With the ${season} season`,
    endsWhenEnded: 'When the club ends it',
    newRole: '＋ New role',
    newRoleName: 'New role',
    pickRole: 'Choose a role',
    submit: 'Add person',
    already: (name: string, roles: string) => `${name} is already in People${roles ? ` as ${roles}` : ''}. The role you pick is added to ${possessive(firstWord(name))} row.`,
    addToRow: (name: string) => `Add role to ${firstWord(name)}`,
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
    submit: 'Add role',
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
    // Owner call 4 of walk §675 (2026-12-15): two people who each sign in are never joined.
    bothSignIn: 'These two each sign in with their own account, so they can’t be joined as one person. If they are two people, press “Not the same person”.',
    sameRow: (a: string, b: string) => `${a} and ${b}`,
    samePrompt: 'Same person?',
  },

  // ── Add people from a file (tab 2's note: First name, Last name, Email, Role and Team; check, then add) ──
  import: {
    title: 'Add people from a file',
    intro: 'A spreadsheet with the columns First name, Last name, Email, Role and Team. Team can be left empty. For someone under 18, add a column called Under 18 and write yes: their Email is then a parent’s, and can be left empty.',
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
    under18Row: 'Under 18',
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

/** "Jordan Patel" → "Jordan" (the drawing's "Jordan's row", "Add role to Jordan"). */
export function firstWord(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}
