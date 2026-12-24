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
import { possessive } from './utils';

const count = (n: number) => n.toLocaleString('en-CA');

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
    /** The list's search box (its hint reads this and "…"); the line under it says what it found, over all events. */
    search: 'Search events',
    searchLine: (n: number, total: number, q: string) => (n
      ? `${n} of ${total} events match “${q}”`
      : `No event matches “${q}”`),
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
    // Carried from 3A (/legal): an event with sign-ups says they go with it (mig 569 removes them at once).
    deleteBodySignups: 'It comes off your events list for good, and its sign-ups go with it. No email is sent.', // (not drawn)
    keep: 'Keep it',
    deleteGo: 'Delete the event',
    // Part 2 (Session 1 drawing, tab 7; ruling 11): Cancel beside Delete.
    fieldTime: 'Field time',
    fieldTimeFrom: (schedule: string) => `From ${schedule}`,
    cancel: 'Cancel this event',
    cancelAsk: (name: string) => `Cancel “${name}”?`,
    /** The ask's body: what stays, what opens up (the field time's words only when it holds some). */
    // "Nobody is emailed." only while nobody is signed up: ruling 11 (Part 3) emails each sign-up still coming.
    cancelBody: (field: string | null, emailed = false) =>
      `It stays on your events list and calendar marked Cancelled${field ? `, and its field time on ${field} opens up` : ''}.${emailed ? '' : ' Nobody is emailed.'}`,
    /** (not drawn) The ask when the event holds time on several fields. */
    cancelBodySeveral: (emailed = false) => `It stays on your events list and calendar marked Cancelled, and its field time opens up.${emailed ? '' : ' Nobody is emailed.'}`,
    /** Ruling 11 (drawn in ask 11): the cancel's count, when people are signed up. */
    cancelSignups: (n: number) => `${count(n)} ${n === 1 ? 'person is' : 'people are'} signed up. Each sign-up gets one email that it’s cancelled.`,
    /** Ruling 11: what went, after a cancel or a put-back that emailed ("Sent to 84. 2 couldn’t be sent."). */
    sentTo: (sent: number, failed: number) => `Sent to ${count(sent)}.${failed ? ` ${count(failed)} couldn’t be sent.` : ''}`,
    /** Ruling 11: Put it back asks first when it emails, or when the clean-up already removed the sign-ups. (not drawn) */
    putBackAsk: (name: string) => `Put “${name}” back?`,
    putBackBody: (n: number) => `${count(n)} ${n === 1 ? 'person is' : 'people are'} signed up. Each sign-up gets one email that it’s back on.`, // (not drawn)
    /** While the count isn't read yet (or couldn't be): the cancel and put-back questions still say who is emailed. */
    cancelSignupsUncounted: 'Anyone signed up gets one email that it’s cancelled.', // (not drawn)
    putBackUncounted: 'Anyone signed up gets one email that it’s back on.', // (not drawn)
    /** Session 3 call 2 (ruled 2026-11-29), word for word. */
    putBackRemoved: (day: string) => `The sign-ups were removed on ${day}. Putting it back brings back the event only.`,
    putBackGo: 'Put it back',
    noticesFailed: 'The emails to the people signed up didn’t go. Tell them another way.', // (not drawn)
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
    // Walk §600 call 2: with the club's public site off the link doesn't open, so the line carries the condition.
    publicPageHint: 'While your public site is on, anyone with the link can open it, even before your site lists it.',
    publicPageNone: 'None. A Club staff event isn’t on your public site.',
    /** The layout of 2026-12-02: the name a screen reader gives the two rows (About, Sign-up) below the grid's width. */
    setupRows: 'The event', // (not drawn)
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
    where: 'Venue',
    whereHint: 'From your venues.',
    noVenueMatch: 'No venue matches that.',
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
    // 3B question 2 (ruled A): an all-day event takes sign-ups through its first day.
    closesOnHint: 'Leave blank to close when the event starts. An all-day event takes sign-ups through its first day.', // (not drawn)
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
  /** The event page's Sign-up half (Part 3 Session 3, drawing tab 7; the layout of 2026-12-02, drawing tabs 1 and 4: the
   *  bottom half of the one event card at a desk, the second row on a phone and the window it opens). */
  signupCard: {
    title: 'Sign-up',
    taking: 'Taking',
    takingUntil: (day: string) => `Yes, until ${day}`,
    takingUntilStart: 'Yes, until the event starts', // (not drawn)
    takingNo: 'No', // (not drawn) the tick is off, or the closing time has passed
    takingCancelled: 'No, cancelled',
    spots: 'Spots',
    noLimit: 'No limit', // (not drawn)
    questions: 'Questions',
    none: 'None',
    health: 'health',
    edit: 'Edit',
    /** The half's pencil, named apart from the About half's "Edit" for a screen reader. (not drawn) */
    editQuestions: 'Edit questions',
    /** The phone's Sign-up row, under its name (drawing tab 4). */
    rowTaking: (spotsLeft: number | null) =>
      (spotsLeft == null ? 'Taking sign-ups' : `Taking sign-ups, ${count(spotsLeft)} ${spotsLeft === 1 ? 'spot' : 'spots'} left`),
    rowClosed: 'Sign-ups closed', // (not drawn)
    /** A priced event a family would be refused from (owner 2026-12-16): the page's card says why. */
    rowNotTaking: 'Not taking sign-ups',
    rowCancelled: 'Closed by the cancel',
  },
  /** Part 3 Session 3B (drawing tab 7, rulings 5 and 6): Who's coming, its export, and a sign-up's window. */
  whosComing: {
    title: 'Who’s coming',
    coming: 'Coming',
    spotsLeft: 'Spots left',
    closes: 'Sign-ups close',
    closedFigure: 'Sign-ups closed', // (not drawn) the figure's label once the closing time has passed
    /** The same figure when sign-ups stopped before that time (cancelled, or the tick taken off): no day to name. */
    closedEarlyLabel: 'Sign-ups', // (not drawn)
    closedEarly: 'Closed', // (not drawn)
    cols: { signup: 'Sign-up', people: 'People', signedUp: 'Signed up' },
    /** The names line under the contact (drawing tab 7): first names, adults then children. */
    names: (adults: readonly string[], children: readonly string[]) => [
      adults.length ? `${adults.join(', ')} (${adults.length === 1 ? 'adult' : 'adults'})` : '',
      children.length ? `${children.join(', ')} (${children.length === 1 ? 'child' : 'children'})` : '',
    ].filter(Boolean).join(', '),
    /** The phone's row line: "2 people, Apr 9". */
    phoneSub: (n: number, day: string) => `${count(n)} ${n === 1 ? 'person' : 'people'}, ${day}`,
    empty: 'No one is signed up.', // (not drawn)
    /** The list's view pill and search (owner rulings 2, 4 and 7 of 2026-12-02; drawing EVENT_PAGE_LAYOUT_AND_REFUNDED_DRAWINGS tabs 2–3). */
    views: {
      label: 'Which sign-ups',
      coming: 'Coming', refunded: 'Refunded', cant_come: 'Can’t come anymore', released: 'Released', taken_off: 'Taken off',
      owed: 'Still to refund', nothing: 'Nothing paid', everyone: 'Everyone',
      /** A cancelled event's name for a family's own "Can't come anymore" (they told the club before the cancel). */
      cantComeCancelled: 'Said they can’t come',
    },
    viewEmpty: 'No sign-ups here.', // (not drawn)
    search: 'Find a sign-up',
    searchLine: (n: number, total: number, q: string) => (n
      ? `${count(n)} of all ${count(total)} ${total === 1 ? 'sign-up matches' : 'sign-ups match'} “${q}”`
      : `No sign-up matches “${q}”`),
    /** A cancelled event (ruling 4 and 5): the card's title and its figures. */
    cancelledTitle: 'Who signed up',
    cancelledBand: { signedUp: 'Signed up', refunded: 'Refunded', owed: 'Still to refund', namesRemoved: 'Names removed' },
    signedUpPeople: (n: number) => `${count(n)} ${n === 1 ? 'person' : 'people'}`,
    /** Each view's own columns (ruling 2). */
    viewCols: {
      amountBack: 'Amount back', backTo: 'Back to', refundedOn: 'Refunded on', by: 'By', saidSoOn: 'Said so on',
      releasedOn: 'Released on', takenOffOn: 'Taken off on', status: 'Status', on: 'On',
    },
    backTo: { card: 'Card', bank_debit: 'Bank account', byHand: 'By hand' },
    /** The Status column's words (the refund pills are the refund words'). */
    status: {
      coming: 'Coming', cant_come: 'Said they can’t come', taken_off: 'Taken off', nothing_paid: 'Nothing paid',
      ended_by_cancel: 'Ended by the cancel', signed_up: 'Signed up',
    },
    healthNote: 'Health answers aren’t in this list. They open from each sign-up, and only the export that says so carries them.',
    healthNoteClosed: 'Health answers aren’t in this list. People who also open Registrations can read them.', // (not drawn)
    /** Ruling 6 (drawing tab 8), once the event has passed (or was cancelled: its clock is 30 days). */
    removeOn: (day: string, cancelled: boolean) => `Sign-ups are removed on ${day}, ${cancelled ? '30 days after the cancel' : '90 days after the event'}. Export them before then if you need them.`,
    removed: (n: number, day: string) => `${count(n)} ${n === 1 ? 'person' : 'people'} signed up. Their sign-ups were removed on ${day}.`,
    window: {
      eyebrow: 'Sign-up', // (not drawn)
      people: 'People', // (not drawn)
      adult: 'Adult',
      child: 'Child',
      notComing: 'Not coming', // (not drawn) a person who came off in Change your answers
      contact: 'Contact', // (not drawn)
      reference: 'Reference', // (not drawn)
      signedUp: 'Signed up',
      answers: 'Answers', // (not drawn)
      forSignup: 'For the sign-up', // (not drawn) the Once per sign-up answers' heading
      noAnswer: 'No answer', // (not drawn)
      healthHidden: 'A health answer. People who open Registrations can read it.',
      healthLoading: 'Loading the health answers…', // (not drawn)
      sendAgain: 'Send the link again',
      takeOff: 'Take off the list',
      takeOffAsk: (name: string) => `Take ${possessive(name)} sign-up off the list?`, // (not drawn)
      // Mig 586 (ruling 7 of 2026-12-02): the answers go now; the names stay under Taken off until the clean-up.
      takeOffBody: (opensSpots: boolean) => `Their answers are deleted now${opensSpots ? ' and their spots open up' : ''}. Their names and contact details stay under Taken off, with the name of who took it off, until this event’s sign-ups are removed. No email is sent; their sign-up link says you took it off the list.`, // (not drawn)
      /** A sign-up off the list (rulings 3 and 7 of 2026-12-02): its window's first fact. */
      whatHappened: 'What happened',
      refundedTo: (amount: string, place: string, day: string, by: string | null) => `Refunded ${amount} to the ${place} on ${day}${by ? `, by ${by}` : ''}.`,
      refundedByHand: (amount: string, day: string, by: string | null) => `Refunded ${amount} by hand on ${day}${by ? `, by ${by}` : ''}.`,
      refundOnItsWay: (amount: string, place: string, day: string, by: string | null) => `Refund of ${amount} on its way to the ${place}. Started on ${day}${by ? `, by ${by}` : ''}.`,
      // Online payments Stage 1 Session B (O0-1, H1; DRAFT for /marketing): held while the payer's bank disputes the payment.
      refundWaitsForDispute: (amount: string, day: string, by: string | null) => `Refund of ${amount} waits for the dispute. Started on ${day}${by ? `, by ${by}` : ''}.`,
      refundByHand: (amount: string, day: string, by: string | null) => `${amount} to refund by hand. Started on ${day}${by ? `, by ${by}` : ''}.`,
      refundWhenClears: (amount: string, day: string, by: string | null) => `${amount} to refund when the bank payment clears. Started on ${day}${by ? `, by ${by}` : ''}.`,
      because: { take_off: 'Taken off the list.', cancel: 'The event was cancelled.', stripe_dashboard: 'Made in your Stripe dashboard.', withdraw: 'Asked to withdraw by the family.' },
      takenOff: (day: string, by: string | null) => `Taken off the list on ${day}${by ? `, by ${by}` : ''}.`,
      saidSo: (day: string) => `Said they can’t come on ${day}.`,
      endedByCancel: (day: string) => `Ended when the event was cancelled on ${day}.`,
      cleanUp: (day: string, cancelled: boolean) => `Their sign-up is removed on ${day}, ${cancelled ? '30 days after the cancel' : '90 days after the event'}, like everyone else’s.`,
      keep: 'Keep it',
      takeOffGo: 'Take off the list', // (not drawn)
      close: 'Close',
    },
    say: {
      gone: 'This sign-up isn’t here any more.', // (not drawn)
      linkStopped: 'This sign-up’s link stopped working 30 days after the event, so there’s nothing to send.', // (not drawn)
      cancelledNothing: 'This event is cancelled, so the sign-up email isn’t sent again.', // (not drawn)
      notSent: 'The email didn’t go. Try again.', // (not drawn)
      sentAgain: (email: string) => `Sent the sign-up link again to ${email}.`, // (not drawn)
      tookOff: 'Taken off the list.', // (not drawn)
      healthFailed: 'The health answers didn’t load. Try again.', // (not drawn)
    },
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
    venueGone: 'That venue isn’t on the Venues tab any more. Choose another.', // (not drawn)
    shownTo: 'Choose who it’s shown to.', // (not drawn)
    aboutLong: 'Keep this to 2,000 characters.', // (not drawn)
    // Part 3 Session 3 (drawing tab 7's notes, ruling 5).
    spots: 'Enter a number of spots from 1 to 5,000, or leave it blank.', // (not drawn)
    closesOn: 'Choose a day, or leave it blank.', // (not drawn)
    closesOnAfter: 'Sign up by needs to be on or before the event’s first day.', // (not drawn)
    // 3B question 1 (ruled A 2026-11-29): the rule stays; the words say why, with the count. Cancelling doesn't unblock the
    // switch (mig 569), so since 2026-11-30 (ruled) the words name only what does.
    peopleSignedUp: (n: number) => `${count(n)} ${n === 1 ? 'person is' : 'people are'} signed up, so this event stays Everyone. Take the sign-ups off the list first.`,
    spotsBelow: (n: number) => `${n.toLocaleString('en-CA')} ${n === 1 ? 'person is' : 'people are'} signed up already. Spots can’t go below ${n.toLocaleString('en-CA')}.`,
    // Part 5 Session 2 (rulings 34, 52; mig 625). (not drawn) /marketing.
    familiesTeamOnly: (n: number) => `${count(n)} ${n === 1 ? 'person has' : 'people have'} signed up on the event’s page, so this event can’t be Each team. Choose Families and teams, or take their sign-ups off the list first.`,
    familiesNeedEveryone: 'Families sign up on an Everyone event. On a Club staff event, choose Each team.',
  },
  say: {
    noPlace: 'Events isn’t one of your pages. The club’s owner can give you access.', // (not drawn; the "not yours" screen's words, /marketing)
    notFound: 'This event isn’t here any more.',
    failed: 'That didn’t save. Try again.', // (not drawn)
  },
} as const;
