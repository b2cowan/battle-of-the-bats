/**
 * EVENTS — EVERY WORD THE PLACE SAYS (Board Ready Stage 5, Part 1). One home, so the window, the list, the page, the routes and
 * the help article cannot spell a thing two ways. The drawn words are the Session 1 drawing's after its `/marketing` pass
 * (BOARD_READY_STAGE5_P1_DRAWINGS.html; plan BOARD_READY_PLAN.md §5 Stage 5, "Part 1 Session 1 drawn"); ask 19's words:
 * "Events", "Add an event", "Shown to" (Everyone, Club staff), "Club events". "Who it's for" is the birth years, never the
 * audience. Words for checks the drawing doesn't show are marked (not drawn) for `/marketing`.
 * ⚠ Nothing here promises a calendar row, a public page or sign-ups that Part 1 doesn't build except the two "Shown to" hints
 * and the empty state, which ruling 7 wrote for the day Events opens (Part 3).
 */
import type { ClubEventKind, ClubEventShownTo } from './club-events';

export const EVENTS_WORDS = {
  place: 'Events',
  loading: 'Loading events…', // (not drawn)
  loadingOne: 'Loading the event…', // (not drawn)
  add: 'Add an event',
  comingCount: (n: number) => `${n} coming up`,
  kinds: {
    banquet: 'Banquet', agm: 'AGM', other: 'Other', champs_day: 'Champs day', clinic: 'Clinic', camp: 'Camp',
  } satisfies Record<ClubEventKind, string>,
  /** The event page's one card, titled by the kind (ask 2). */
  cardTitle: {
    banquet: 'About the banquet', agm: 'About the AGM', other: 'About the event',
    champs_day: 'About the champs day', clinic: 'About the clinic', camp: 'About the camp',
  } satisfies Record<ClubEventKind, string>,
  shownTo: { everyone: 'Everyone', staff: 'Club staff' } satisfies Record<ClubEventShownTo, string>,
  shownToHint: {
    everyone: 'On your public site and your calendar',
    // /legal 2026-11-28 (Part 2 Session 3): once listed on a team, a Club staff event reaches that team's staff and their
    // calendar feeds — "calendar only" was no longer true.
    staff: 'On your calendar and the staff schedules of teams you list it on, not your public site',
  } satisfies Record<ClubEventShownTo, string>,
  /** The row's chip on a staff event only (ask 1). */
  staffChip: 'Club staff',
  allDay: 'All day',
  eachDay: 'each day',
  list: {
    emptyTitle: 'No events yet',
    emptyBody: 'Add your banquet, your AGM or a coaches’ meeting. An event for everyone shows on your public site and your calendar.',
    noneComing: 'No upcoming events.',
    past: 'Past events',
    loadFailed: 'Events didn’t load. Reload the page to try again.',
  },
  page: {
    edit: 'Edit',
    when: 'When',
    where: 'Where',
    shownTo: 'Shown to',
    about: 'About it',
    delete: 'Delete this event',
    // /marketing 2026-11-27: quoted, so any name reads as a name (the house form, club-form-words' "Delete “{label}”?").
    deleteAsk: (name: string) => `Delete “${name}”?`,
    deleteBody: 'It comes off your events list for good.',
    keep: 'Keep it',
    deleteGo: 'Delete the event',
    // Part 2 (Session 1 drawing, tab 7; ruling 11): Cancel beside Delete.
    fieldTime: 'Field time',
    fieldTimeFrom: (schedule: string) => `From ${schedule}`,
    cancel: 'Cancel this event',
    cancelAsk: (name: string) => `Cancel “${name}”?`,
    /** The ask's body: what stays, what opens up (the field time's words only when it holds some). */
    cancelBody: (field: string | null) =>
      `It stays on your events list and calendar marked Cancelled${field ? `, and its field time on ${field} opens up` : ''}. Nobody is emailed.`,
    /** (not drawn) The ask when the event holds time on several fields. */
    cancelBodySeveral: 'It stays on your events list and calendar marked Cancelled, and its field time opens up. Nobody is emailed.',
    cancelGo: 'Cancel the event',
    cancelled: 'Cancelled',
    /** The notice on a cancelled event's page, with its door. */
    cancelledNotice: (hadFieldTime: boolean) => (hadFieldTime ? 'Cancelled. Its field time is open again.' : 'Cancelled.'),
    putBack: 'Put it back',
    /** Ruling 12: the amber line while a closure of its place lasts. */
    // Says only that the place is closed: the club's closure line was written for the families' email and the coaches'
    // copy (Close a place's hint says so), so it is never quoted here (walk §589 call 1, ruled A 2026-11-28, /legal).
    closed: (place: string | null, when: string) => `${place ? `${place} is` : 'Every place is'} closed ${when}.`,
    closedStays: 'The event stays as it is until you change it.',
    // Part 3 Session 2 (drawing tab 1, ruling 2): the event's public address, with Copy link.
    publicPage: 'Public page',
    copyLink: 'Copy link',
    copied: 'Copied',
    publicPageHint: 'Anyone with the link can open it, even before your site lists it.',
    publicPageNone: 'None. A Club staff event isn’t on your public site.',
    /** (not drawn) An address to an event that is not this club's, or was deleted. */
    gone: 'This event isn’t here any more.',
    goneBack: 'Back to Events',
  },
  window: {
    addTitle: 'Add an event',
    eyebrow: 'Event',
    name: 'Name',
    // Part 3 Session 1 ruling 4 (/legal MUST-FIX): the name is public (the page, its card, the sitemap and the address).
    nameHint: 'This name is public. Don’t use a child’s name.',
    kind: 'Kind',
    day: 'Day',
    firstDay: 'First day',
    lastDay: 'Last day',
    severalDays: 'Several days',
    time: 'Time',
    timeEachDay: 'Time each day',
    to: 'to',
    timePlaceholder: 'Choose a time',
    where: 'Where',
    whereHint: 'From your Venue library.',
    wherePlaceholder: 'Choose a venue',
    addVenue: '＋ Add a venue',
    shownTo: 'Shown to',
    about: 'About it',
    aboutHint: 'Don’t write a child’s name or health details here.',
    cancel: 'Cancel',
    addGo: 'Add event',
    doneEditing: 'Done editing',
    // Part 3 Session 3 (drawing tab 7, ruling 5): the Sign-up section, after Shown to, only for Everyone.
    signupSection: 'Sign-up',
    signupTick: 'Take sign-ups on the event’s page',
    signupTickHint: 'Free. Families sign up with no account and get a link to their sign-up.',
    spots: 'Spots',
    spotsHint: 'Leave blank for no limit. Counts people.',
    closesOn: 'Sign up by',
    closesOnHint: 'Leave blank to close when the event starts.',
    signupHint: 'Each person is asked for a name and whether they’re an adult or a child. Add your own questions on the event’s page after you add it.',
    /** The footer's line beside Add event while the tick is on. */
    taking: (spots: number | null) => (spots == null ? 'Taking sign-ups' : `Taking sign-ups, ${spots.toLocaleString('en-CA')} ${spots === 1 ? 'spot' : 'spots'}`),
  },
  /** Part 3 Session 3 (ruling 5): Edit questions' page, Stage 4's editor with the event's shape. (not drawn) */
  questions: {
    title: 'Sign-up questions',
    fixedTitle: 'Every sign-up asks',
    fixed: ['Each person’s first and last name', 'Adult or child', 'A contact name and email'],
    fixedHint: 'Families get a link to their sign-up at that email. Nothing else is asked unless you add it here.',
    lede: 'Ask for each person, or once per sign-up. Health answers are limited to people who also open Registrations.',
    noQuestionsLine: 'No questions of your own yet. Add one, like a meal choice or a T-shirt size.',
  },
  /** Part 3 Session 3 (drawing tab 7): the event page's Sign-up card. */
  signupCard: {
    title: 'Sign-up',
    taking: 'Taking sign-ups',
    until: (day: string) => `Until ${day}`,
    untilStart: 'Until the event starts', // (not drawn)
    closed: 'Closed', // (not drawn) the tick is off, the event is cancelled, or the closing time has passed
    spots: 'Spots',
    noLimit: 'No limit', // (not drawn)
    perPerson: 'For each person',
    once: 'Once per sign-up',
    none: 'None', // (not drawn)
    health: 'health',
    editQuestions: 'Edit questions',
  },
  toast: { added: 'Event added.', deleted: 'Event deleted.', cancelled: 'Event cancelled.', putBack: 'Event put back.' },
  check: {
    name: 'Name the event.', // (not drawn)
    nameLong: 'Keep the name to 100 characters.', // (not drawn)
    kind: 'Choose a kind.', // (not drawn)
    day: 'Choose a day.', // (not drawn)
    firstDay: 'Choose the first day.', // (not drawn)
    lastDay: 'Choose the last day.', // (not drawn)
    lastDayAfter: 'The last day needs to be after the first.', // (not drawn)
    startTime: 'Choose a start time, or tick All day.',
    endTime: 'Choose an end time, or leave it blank.', // (not drawn)
    endBeforeStart: 'The end needs to be after the start. For an evening past midnight, leave the end blank.',
    venue: 'Choose a venue.', // (not drawn)
    venueGone: 'That venue isn’t in your Venue library any more. Choose another.', // (not drawn)
    shownTo: 'Choose who it’s shown to.', // (not drawn)
    aboutLong: 'Keep this to 2,000 characters.', // (not drawn)
    // Part 3 Session 3 (drawing tab 7's notes, ruling 5).
    spots: 'Enter a number of spots from 1 to 5,000, or leave it blank.', // (not drawn)
    closesOn: 'Choose a day, or leave it blank.', // (not drawn)
    closesOnAfter: 'Sign up by needs to be on or before the event’s first day.', // (not drawn)
    peopleSignedUp: 'People are signed up. Close the sign-up first.',
    spotsBelow: (n: number) => `${n.toLocaleString('en-CA')} ${n === 1 ? 'person is' : 'people are'} signed up already. Spots can’t go below ${n.toLocaleString('en-CA')}.`,
  },
  say: {
    noPlace: 'Events isn’t one of your pages. The club’s owner can give you access.', // (not drawn; the "not yours" screen's words, /marketing)
    notFound: 'This event isn’t here any more.',
    failed: 'That didn’t save. Try again.', // (not drawn)
  },
} as const;
