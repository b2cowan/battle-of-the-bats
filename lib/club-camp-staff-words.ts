/**
 * THE WORDS OF A CAMP'S INSTRUCTORS AND HELPERS (Board Ready Stage 7, Session 5; drawing tab 8, asks C12a to C12d, C19, C20,
 * C23, C24). One home for every sentence the club, the invited instructor and the instructor's phone read. The window's and the
 * accept page's lines are the drawing's own; the invite email's were written in Session 5 on the house-league coach invite's
 * shipped email (owner 2026-12-21, ruling 3 of the session), checked by /legal and /marketing.
 */

import { VOLUNTEER_LOADING } from './bar-loading-words';
import { possessive } from './utils';
import { INSTRUCTOR_WORDS } from './volunteer-words';

/** "Week 1", "Week 1 and Week 2", "Week 1, Week 2 and Week 3". */
export function sessionsList(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}


export const STAFF_WORDS = {
  // ── The camp page, club side ────────────────────────────────────────────────────────────────
  part: {
    heading: 'Instructors and helpers',
    empty: 'No instructors or helpers yet.',
    add: 'Add an instructor or helper',
    cols: { name: 'Name', role: 'Role', sessions: 'Sessions', state: 'Sign-in' },
    role: { instructor: 'Instructor', helper: 'Helper' } as const,
    state: {
      helper: 'No sign-in',
      invited: 'Invited',
      invite_failed: 'Invite didn’t send',
      expired: 'Invite expired',
      accepted: 'Signed in',
    } as const,
    sendAgain: 'Send the invite again',
    sent: (first: string) => `Invite sent to ${first}.`,
    change: 'Change sessions',
    remove: 'Remove',
    removeTitle: (name: string, camp: string) => `Remove ${name} from ${camp}?`,
    removeInstructor: (first: string) => `${possessive(first)} access ends now. A list already open on their phone clears when it next loads. Their own account isn’t touched.`,
    removeHelper: (first: string) => `${possessive(first)} name comes off the camp’s sessions.`,
    removed: (name: string) => `${name} was removed.`,
    /** C19: a marked-off health answer the club should know its instructors won't see. */
    hiddenHealth: (n: number) => (n === 1
      ? '1 child has a health answer your instructors can’t see.'
      : `${n} children have a health answer your instructors can’t see.`),
    editQuestions: 'Edit questions',
    saved: 'Saved.',
  },

  // ── Add an instructor or helper (the window) ────────────────────────────────────────────────
  window: {
    title: 'Add an instructor or helper',
    changeTitle: (name: string) => `${possessive(name)} sessions`,
    person: 'Person',
    personHint: 'From People. Not there? Add them here.',
    pick: 'Choose a person',
    // Only when two people share a name (the window shows no list of People's addresses).
    personWithEmail: (name: string, email: string) => `${name} (${email})`,
    pickInstead: 'Choose from People instead',
    kind: 'Instructor or helper',
    addHere: 'Add them here',
    first: 'First name',
    last: 'Last name',
    // An adult is filed in People by their address, so it is needed for a helper too. The parent's optional label shows only once
    // Under 18 is ticked (owner 2026-12-22: no line under the tick saying so).
    email: 'Email (required)',
    parentEmail: 'Parent’s email (optional)',
    under18: 'Under 18',
    instructor: 'Instructor',
    instructorHint: 'Signs in and sees their sessions’ children.',
    // Owner ruling 2026-12-23 (Session 5 second half): an instructor may see health answers, so only someone who may read them
    // adds one. Said under the greyed choice, in the staff-who-run-sign-ups words the sign-up window uses for health answers.
    instructorHealthOnly: 'Only people who also open Registrations can add an instructor, because an instructor may see health answers.',
    // Under the session ticks of an instructor's own line, for the same reader (/marketing 2026-12-23).
    sessionsLocked: 'Only people who also open Registrations can give an instructor more sessions. You can still take sessions away.',
    helper: 'Helper',
    helperHint: 'Any age. No sign-in. Their name shows on the session.',
    sessions: 'Sessions',
    instructorNote: (first: string, sessions: string) =>
      `${first} gets one email to sign in. ${first} sees only the accepted children in ${sessions}, from the day before each starts to the day after each ends.`,
    helperNote: (first: string, sessions: string, under18: boolean) =>
      `Adding ${first} here sends no invite and gives no sign-in or children’s information.${under18 ? '' : ' If you ask helpers for a document, reminders about it go to the email in People, if it has one.'} Your staff and the instructors in ${sessions} see ${possessive(first)} name.`,
    addInstructor: 'Add and send the invite',
    addHelper: 'Add helper',
    save: 'Save',
    cancel: 'Cancel',
    added: (first: string, instructor: boolean) => (instructor ? `${first} was added and invited.` : `${first} was added.`),
    addedNoMail: (first: string) => `${first} was added, but the invite didn’t send. Use Send the invite again on their line.`,
  },

  // Refusals: the window's own sentences.
  say: {
    noPerson: 'Choose a person, or add them here.',
    noName: 'Write their first and last name.',
    noEmail: 'Write their email.',
    badEmail: 'That email doesn’t look right.',
    noSessions: 'Tick at least one session.',
    under18: 'A person under 18 can be a helper, not an instructor.',
    noOwnEmail: 'An instructor needs their own email in People.',
    already: (name: string) => `${name} is already on this camp.`,
    gone: 'That person or line is no longer here. Close the window and open it again.',
    notAccepted: 'Only an instructor who hasn’t signed in yet can be sent the invite again.',
    // The server's answer to someone who opens Events but not sign-ups (owner ruling 2026-12-23).
    instructorHealthOnly: 'Only people who also open Registrations can add an instructor, give an instructor more sessions or send an invite again.',
    failed: 'That didn’t save. Try again.',
  },

  // ── The sign-up's record (club side): the health openings (C12c) ────────────────────────────
  // Each opening is still recorded and read in the Audit log; the window does not list them (owner 2026-12-22: the trail
  // belongs in the Audit log, not the sign-up).
  record: {
    unrecorded: 'The health answers can’t open right now, because opening them couldn’t be recorded. Try again in a moment.',
  },

  // ── The question editor's switch (C20) ──────────────────────────────────────────────────────
  question: {
    instructor: 'An instructor may see this answer',
    instructorHint: 'The child’s instructor sees it from the day before their session to the day after. A health answer shows as a Health button, and each opening is recorded; another answer shows when they tap the child’s name. The form tells families.',
    // Turning it on for an answered question asks first (/legal 2026-12-22, owner ruling: the lock came out, the club decides).
    // `count` is the editor's own answers figure: "Answers for 12 children" / "Answers from 5 sign-ups".
    confirmTitle: 'Let instructors read the answers already given?',
    confirmBody: (count: string) => `${count} were given before the form said an instructor can read them. From now on, each child’s instructor can read them too.`,
    confirmCount: (n: number, once: boolean) => (once ? `Answers from ${n === 1 ? '1 sign-up' : `${n} sign-ups`}` : `Answers for ${n === 1 ? '1 child' : `${n} children`}`),
    confirmAction: 'Turn on',
    chip: 'Instructor sees',
  },

  // ── The invite email (written Session 5, on the house-league coach invite) ──────────────────
  mail: {
    subject: (club: string, camp: string) => `${club} added you as an instructor for ${camp}`,
    title: (club: string, camp: string) => `${club} added you as an instructor for ${camp}`,
    body: (club: string, sessions: string) =>
      `You’ll see the children in ${sessions} on your phone and tick who is here each day.`,
    button: 'Accept and open your sessions',
    foot: (email: string) => `This link works for 7 days and signs in with ${email}. If you don’t have a FieldLogicHQ account, you’ll set one up first. If you weren’t expecting this, you can safely ignore this email.`,
  },

  // ── Accepting the invite (drawn) ────────────────────────────────────────────────────────────
  accept: {
    loading: 'Loading your invitation…',
    title: (camp: string) => `You’re invited to instruct ${camp}`,
    line: (club: string, sessions: string, when: string) =>
      `${club} added you as an instructor for ${sessions}, ${when}. You’ll see the children accepted into your sessions on your phone, from the day before each starts to the day after it ends, and tick who is here each day.`,
    signedInAs: (email: string) => `Signed in as ${email}`,
    ageTick: 'I am 18 or older.',
    noAge: 'Tick that you are 18 or older to accept.',
    accept: 'Accept',
    opening: 'Opening…',
    ends: (session: string, club: string) => `Your access ends the day after ${session} ends, or sooner if ${club} removes you.`,
    createAndAccept: 'Create account and accept',
    signInToAccept: 'Sign in to accept',
    welcomeBack: (email: string) => `You already have a FieldLogicHQ account for ${email}. Sign in to accept.`,
    setPassword: 'Set a password to finish.',
    other: (invited: string, signedIn: string) => `This invite was sent to ${invited}, but you’re signed in as ${signedIn}. Sign out and continue with the invited email.`,
    otherTitle: 'You’re signed in as a different account',
    switchTo: (email: string) => `Sign out & continue as ${email}`,
    usedTitle: 'Already accepted',
    used: 'You’ve already accepted this invite.',
    openSessions: 'Open your sessions',
    keepIt: 'To open them in one tap, add your sessions page to your phone’s home screen.',
    goneTitle: 'Invite expired',
    gone: (club: string) => `This invite is no longer available. Ask ${club} to send a new one.`,
    badTitle: 'Invite unavailable',
    bad: 'This invite link is not valid.',
    missing: 'This invite link is incomplete. Open it again from the email.',
    wrongEmail: (email: string) => `This invite was sent to ${email}. Sign out, then open the link again and sign in with that address.`,
    signInFirst: 'Please sign in first.',
    // Opened from the card on Home and Today (owner 2026-12-22): signed out since, an address not yet confirmed, or gone.
    signInTitle: 'Sign in to open your invitation',
    confirmFirst: 'Confirm your email address first, from the link we sent when you made your account. Or open the invite from its email.',
    badCard: 'This invitation is no longer available.',
    failed: 'That didn’t work. Try again.',
    verify: (email: string) => `We sent a link to ${email}. Open it to finish creating your account, then open this invite again.`,
    signInFailed: 'Your account was made, but signing in didn’t work. Sign in from the sign-in page.',
  },

  // ── The invite waiting on Home and Today (owner 2026-12-22, after walk §717): it opens the accept page, where the tick is ──
  card: {
    headline: (club: string, camp: string) => `${club} invited you to instruct ${camp}`,
    open: 'Open invitation',
  },

  // ── The instructor's phone (drawn) ──────────────────────────────────────────────────────────
  phone: {
    title: INSTRUCTOR_WORDS.title,
    loading: VOLUNTEER_LOADING.sessions,
    none: 'You have no camp sessions here.',
    removed: (camp: string) => `You’re no longer an instructor for ${camp}.`,
    before: (session: string, starts: string, opens: string) => `${session} starts ${starts}. Your list opens ${opens}.`,
    after: (session: string) => `${session} has ended. You no longer see its children.`,
    cancelled: (session: string) => `${session} was cancelled.`,
    // dot-join-ok: the phone bar's quiet caption under the camp's name, as drawn (tab 8, "Week 2 · Mon, Jul 12 · day 1 of 5").
    dayLine: (session: string, day: string, n: number, of: number) => `${session} · ${day} · day ${n} of ${of}`,
    // dot-join-ok: the same caption on a day with no session.
    offDay: (session: string, day: string) => `${session} · ${day}`,
    hereToday: 'Here today',
    hereCount: (n: number, of: number) => `${n} of ${of}`,
    helping: 'Helping',
    noChildren: 'No accepted children in this session yet.',
    health: 'Health',
    // The family's photo answer, unless it is Yes (owner 2026-12-30): the mark on the child's row, and what it asks.
    noPhotos: 'No photos',
    noPhotosNote: '“No photos” means the family hasn’t said yes. Don’t post a photo that shows the child.',
    here: (name: string) => `${name} is here`,
    notSent: 'Not sent yet',
    waitingLine: (n: number) => (n === 1 ? '1 tick isn’t sent yet. It goes when you have signal.' : `${n} ticks aren’t sent yet. They go when you have signal.`),
    sendNow: 'Send now',
    // The ticks wait only on the open page, so signing in again starts without them: it never promises to send them.
    signedOut: 'You’re signed out, so your ticks can’t be sent. Sign in, then tick them again.',
    // Leaving by the arrow, Today, Sign out or Sign in while ticks haven't gone (owner 2026-12-24).
    leaving: (n: number) => (n === 1 ? '1 tick isn’t sent yet. If you leave now, it’s lost.' : `${n} ticks aren’t sent yet. If you leave now, they’re lost.`),
    signIn: 'Sign in',
    noTicksToday: 'You can tick who is here on the session’s days.',
    sheetFoot: (club: string, until: string) => `Opening this is recorded for ${club}. You can see it until ${until}.`,
    failed: 'This can’t open right now. Try again in a moment. If a child needs help now, call 911.',
    // dot-join-ok: one button naming who it calls and the number, as drawn (tab 8).
    call: (guardian: string, phone: string) => `Call ${guardian} · ${phone}`,
    noPhone: 'No phone on the sign-up.',
    close: 'Close',
    // Which session, when they have more than one (owner 2026-12-31): the camp and its dates under each session's name.
    sessionLabel: 'Session',
    sessionSub: (camp: string, dates: string | null) => [camp, dates].filter(Boolean).join(' · '), // dot-join-ok: the dropdown's second line, as the owner agreed it
    readFailed: 'Your sessions couldn’t load. Check your connection and try again.',
    again: 'Try again',
  },

  // The club's audit log lines' own words (the log screen names them).
  audit: {
    healthOpened: 'Opened a camp child’s health answers, as their instructor',
    healthOpenedClub: 'Opened a camp sign-up’s health answers',
    phoneOpened: 'Tapped a child’s name to show a camp guardian’s phone',
    staffAdded: (kind: 'instructor' | 'helper') => (kind === 'helper' ? 'Put a helper on a camp' : 'Put an instructor on a camp'),
    staffRemoved: (kind: 'instructor' | 'helper') => (kind === 'helper' ? 'Took a helper off a camp' : 'Took an instructor off a camp'),
    // "An instructor may see this answer" turned on or off on a camp question (owner 2026-12-22: the lock came out, so the
    // decision that lets an instructor read answers already given is on the log).
    instructorOn: 'Let a camp’s instructors read a question’s answers',
    instructorOff: 'Stopped a camp’s instructors reading a question’s answers',
    answersGiven: (n: number) => (n === 1 ? '1 answer already given' : `${n} answers already given`),
    staffSessions: (kind: 'instructor' | 'helper') => (kind === 'helper' ? 'Changed a camp helper’s sessions' : 'Changed a camp instructor’s sessions'),
    // Sessions 3 and 4's lines (second half, 2026-12-23): the camp is the "To"; never a child's or a family's name.
    signup: {
      approve: 'Accepted a child on a camp session',
      decline: 'Declined a child on a camp session',
      declineAll: 'Declined a whole camp sign-up',
      photo: (yes: boolean) => `Recorded a camp child’s written photo answer: ${yes ? 'Yes' : 'No'}`,
      waitlist: 'Put a child on a camp session’s waitlist',
      offer: 'Offered a child a spot on a camp session',
      more_time: 'Gave a family more time to keep a camp spot',
      take_back: 'Took back the offer of a camp spot',
      take_off: 'Took a child off a camp session that had started',
      move: 'Moved a child to another camp session',
      add: 'Added a camp sign-up by hand',
      sendLink: 'Sent a family their camp sign-up link again',
      restReminder: (n: number) => (n === 1 ? 'Sent 1 family a reminder about the rest of a camp fee' : `Sent ${n} families a reminder about the rest of a camp fee`),
      sessionCancel: 'Cancelled a camp session',
      sessionPutBack: 'Put a cancelled camp session back',
      received: (amount: string | null) => (amount ? `Marked ${amount} received on a camp sign-up` : 'Marked a payment received on a camp sign-up'),
      undone: 'Undid a payment marked received on a camp sign-up',
      withdrawYes: (amount: string | null) => (amount ? `Said yes to a request to withdraw from a camp, ${amount} back` : 'Said yes to a request to withdraw from a camp'),
      refund: (amount: string | null) => (amount ? `Refunded ${amount} on a camp sign-up` : 'Refunded a camp sign-up'),
      kept: (amount: string | null) => (amount ? `Kept ${amount} on a camp sign-up: nothing refunded` : 'Nothing refunded on a camp sign-up'),
      withdrawNo: 'Said no to a request to withdraw from a camp',
      refundMarked: 'Marked a camp refund sent',
    },
  },
} as const;
