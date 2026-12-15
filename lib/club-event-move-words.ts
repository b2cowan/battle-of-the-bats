/**
 * MOVE THIS EVENT and EMAIL ME MY LINK — every word (Board Ready Stage 5 Part 4 Session 4B, Session 2; mig 592). Drawing
 * https://claude.ai/artifact/FtW4FovinYoJmA2sMeBek2 tabs 1, 5 and 6, with /legal 4B's words where they differ
 * (docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md M1, M3, S7, S8, S9). Words the drawing doesn't show are marked
 * "(not drawn)" for the close's /legal and /marketing passes. No attendee is ever named in an email or a notice (/legal M4).
 */
import { askLine, questionsLine } from './club-event-refund-words';
import { joinWithAnd } from './utils';
import { promisedOrPolicy } from './club-event-paid-words';

type Rail = 'card' | 'bank_debit';

export const MOVE_WORDS = {
  door: 'Move this event',

  /** The event window, once anyone is paid or held (tab 1): day, start time and venue read as plain values. */
  locked: {
    notice: (n: number) => (n === 1
      ? '1 sign-up is paid or held. Changing the day, start time or venue emails it.'
      : `${n} sign-ups are paid or held. Changing the day, start time or venue emails each one.`),
    /** A cancelled event can't be moved, but the database still holds its day and venue while a sign-up with money stands (Part 4 Session 5). */
    // /legal 2026-12-03: says how the lock lifts.
    cancelledNotice: (n: number) => (n === 1
      ? 'This event is cancelled and 1 sign-up is still paid or held, so its day, start time and venue can’t change. They can change again once it is refunded or taken off.'
      : `This event is cancelled and ${n} sign-ups are still paid or held, so its day, start time and venue can’t change. They can change again once they are refunded or taken off.`),
    endHint: 'The end time still changes here with no email.', // (not drawn as a line; the drawing's note says it)
  },

  /** The Move window (tab 1, desk and phone; /legal M3). */
  window: {
    title: 'Move this event',
    now: (when: string, venue: string) => `Now ${when}, at ${venue}`,
    told: (n: number) => (n === 1
      ? 'The 1 sign-up gets one email with the new day, time and venue.'
      : `Each of the ${n} sign-ups gets one email with the new day, time and venue.`),
    /** Part 4 (drawing tab 2): with teams on the event, the families are named as such. */
    toldFamilies: (n: number) => (n === 1
      ? 'The 1 family sign-up gets one email with the new day, time and venue.'
      : `Each of the ${n} family sign-ups gets one email with the new day, time and venue.`),
    /** Gap 3 (owner 2026-12-03; /accounting SHOULD 2): families on Stripe's page now are not emailed, and if they pay they can ask to
     *  withdraw like anyone else. Shown only when there are some; the fee sentence of `limit` then counts them too. */
    // "A move is the club's choice" (RULED 2026-12-14): whether they are refunded is the tick's, so this says only that they can ask.
    paying: (n: number) => (n === 1
      ? '1 sign-up is paying now. If it pays, it can ask to withdraw too.'
      : `${n} sign-ups are paying now. If they pay, they can ask to withdraw too.`),
    /** The one choice (ruling item 2), unticked by default. Fixed once the move is saved: the emails go with it (/legal M4). */
    refundAll: 'Refund anyone who asks, in full, until the new day',
    /** Ticked (/legal S3: today's line). /legal M3: the limit is in the words the club reads before the press. */
    limit: (event: string, fee: boolean) =>
      `Anyone who paid can ask to withdraw until ${event} starts, and you refund what they paid${fee ? ', including the processing fee they paid. Stripe and FieldLogicHQ don’t return that fee to you, so refunding it comes out of your Stripe balance' : ''}.`,
    /** Unticked (/legal S3): the call is the club's, and so is its duty as the seller. */
    yourPolicy: 'Anyone can still ask to withdraw until the event starts, and you answer under your refund policy. If someone can’t come on the new day, the law may still expect a refund. That call is yours.',
    /** Unticked, when some sign-ups were promised already: a later unticked move never takes a promise back (/legal M4). */
    keptPromise: (n: number) => (n === 1
      ? '1 sign-up was promised a full refund at an earlier move, or paid under a refund line that promised one. It keeps that promise whichever you choose.'
      : `${n} sign-ups were promised a full refund at an earlier move, or paid under a refund line that promised one. They keep that promise whichever you choose.`),
    fieldTime: (day: string) => `The field time this event held on ${day} opens up.`,
    cancel: 'Cancel',
    go: 'Move it and tell them',
    refuse: {
      gone: 'This event was deleted.', // (not drawn)
      cancelled: 'This event is cancelled, so it can’t move.', // (not drawn)
      started: 'This event has started, so it can’t move.', // (not drawn; /legal S6)
      day_past: 'Choose a day that hasn’t passed.', // (not drawn)
      time_past: 'Choose a start time that hasn’t passed.', // (not drawn)
      nothing: 'Change the day, the start time or the venue to move this event.', // (not drawn)
      no_one: 'No one is paid or held now, so change the day, time or venue in the event’s own window.', // (not drawn)
      venue_gone: 'Choose a venue from your list.', // (not drawn)
      failed: 'The event didn’t move. Try again.', // (not drawn)
    },
  },

  /** The page notice after the press (tab 1's caption): what moved, then what was sent. */
  done: {
    // "7:00 p.m." already ends the sentence.
    to: (what: string) => (what.endsWith('.') ? `Moved to ${what}` : `Moved to ${what}.`),
    allEmailed: (n: number) => (n === 1 ? '1 sign-up was emailed.' : `All ${n} sign-ups were emailed.`),
    someFailed: (sent: number, failed: number) => `Sent to ${sent}. ${failed} couldn’t be sent.`,
    sendFailed: 'The emails didn’t go. Move this event can’t send them again, so write to the families yourself.', // (not drawn; a second press finds nothing changed)
  },

  /** Every other door that would change the day, start time or venue (/legal M5, S8): it points to Move this event. */
  refuse: {
    window: 'Sign-ups are paid or held, so the day, start time and venue change only through Move this event.', // (not drawn)
    /** A Venue library rename or address change while a paid event is held there (owner call 1, 2026-12-03). */
    venue: (events: readonly string[]) =>
      `${joinWithAnd(events.map(e => `“${e}”`))} ${events.length === 1 ? 'is' : 'are'} held here with sign-ups paid or held. To change where ${events.length === 1 ? 'it is' : 'they are'} held, use Move this event on ${events.length === 1 ? 'that event' : 'each event'}. The venue’s name and address can change once no one is paid or held.`, // (not drawn)
  },

  /** The move emails (tab 6; /legal M1's four wordings). One per sign-up still holding spots. */
  email: {
    subject: (event: string) => `${event} has moved`,
    heading: (event: string) => `${event} has moved`,
    opening: (club: string, event: string) => `${club} has changed when or where ${event} is.`,
    now: (when: string, venue: string) => `Now: ${when}, at ${venue}.`,
    before: (when: string, venue: string) => `Before: ${when}, at ${venue}.`,
    stays: 'Your sign-up stays as it is, with the same spots and the same prices.',
    /** /legal M2: the refund side (a ticked move, or a payment whose stored line promised it) reads "will refund"; the other side
     *  reads the club's policy (/legal M3's drafted words). */
    paid: (club: string, event: string, promised: boolean) =>
      `If you can’t come on the new day or at the new place, open Your sign-up and choose Ask to withdraw. ${promisedOrPolicy(club, promised)} You can ask until ${event} starts.`,
    /** /legal M1's word order. */
    clearing: (club: string, event: string, promised: boolean) =>
      `Your bank payment is still clearing. Once it clears, open Your sign-up and choose Ask to withdraw if you can’t come on the new day or at the new place. ${promisedOrPolicy(club, promised)} You can ask until ${event} starts.`,
    takenBack: (club: string, rail: Rail | null, contact: string | null) =>
      `Your ${rail === 'card' ? 'card company' : 'bank'} took back your payment, so ${club} decides what happens to your sign-up. If you can’t come on the new day or at the new place, ${askLine(contact, club)}.`,
    held: 'If you can’t come, open Your sign-up and choose Can’t come anymore. Nothing is charged for it.',
    /** A hold the move shortened (owner 2026-12-03, /legal call 2): said in place of "stays as it is", which would be false. "When
     *  sign-ups close", not "when it starts": the closing moment is the earlier of the start and the sign-up closing day. */
    heldShorter: (when: string, event: string) => `Your spots are now held until ${when}, when sign-ups for ${event} close.`,
    questions: questionsLine,
    small: 'Anyone with this link can open your sign-up, so keep it to yourself.',
  },

  /** The family's Your sign-up (tab 2; /legal S9). */
  mine: {
    movedFrom: (day: string) => `Moved from ${day}.`,
    endTimeChanged: 'The end time changed.',
  },

  /** The club's Needs attention (/legal M3's desk line, S7's reminder; the contact's name only, a count). The refund side only says
   *  "you refund"; after an unticked move the request is answered under the club's policy (/legal M2, M3). */
  notice: {
    movedBody: (contact: string, people: string, day: string) =>
      `${contact} asked to withdraw ${people} on ${day}. You moved this event, so you refund what they paid. The request stays here to answer after the event starts.`, // (not drawn)
    /** After an unticked move: a fact line, so the club decides knowing it (/legal S4). */
    movedBodyPolicy: (contact: string, people: string, day: string) =>
      `${contact} asked to withdraw ${people} on ${day}, after you moved this event. You decide under your refund policy.`, // (not drawn)
    reminderTitle: (event: string) => `A refund is still owed: ${event}`, // (not drawn)
    reminderBody: (contact: string, day: string) =>
      `${contact} asked to withdraw on ${day} and is waiting for your answer. You moved this event, so you refund what they paid.`, // (not drawn)
    /** /legal S2: every request after a move is reminded, ticked or not. */
    reminderTitlePolicy: (event: string) => `A request to withdraw is still open: ${event}`, // (not drawn)
    reminderBodyPolicy: (contact: string, day: string) =>
      `${contact} asked to withdraw on ${day}, after you moved this event, and is waiting for your answer.`, // (not drawn)
  },
} as const;


/**
 * EMAIL ME MY LINK on a club event (tab 5; ruling 6; /legal M9): the same answer whether or not the address has a sign-up.
 * The house league's words (`SIGNUP_LINK_WORDS`) where they match; the event's own where it differs.
 */
export const EVENT_LINK_WORDS = {
  already: 'Already signed up?',
  door: 'Email me my link',
  deadTitle: 'This link no longer works',
  deadLine: 'The club may have sent you a newer one, so check your inbox. Or have your link sent again.',
  /** /legal 4B S1 (owner 2026-12-03): a link that has stopped is a page with no form, not an email. */
  endedTitle: 'This sign-up has ended',
  endedBody: (club: string) => `The link stops working 30 days after the event. The confirmation email ${club} sent when you signed up is your copy.`, // (not drawn)
  emailLabel: 'Your email',
  emailPlaceholder: 'you@example.com',
  sending: 'Sending…',
  sentTitle: 'Check your inbox',
  sentBody: (event: string) => ({ before: 'If ', after: ` has a sign-up for ${event}, the link is on its way. It can take a few minutes, so check junk mail too.` }),
  sentNote: (club: string) => `Nothing came? You may have signed up with a different email. Ask ${club} and quote your reference if you have it.`,
  tryAgain: 'Try a different email',
  errEmail: 'Enter the email you signed up with.',
  errGeneric: 'Something went wrong. Please try again.',
  tooMany: 'Too many attempts. Please wait a few minutes and try again.',
  mail: {
    // dot-join-ok: the drawn subject, the house league's ("Your sign-up link · {season}").
    subject: (event: string) => `Your sign-up link · ${event}`,
    heading: 'Your sign-up link',
    body: (event: string, when: string) => `You asked for the link to your sign-up for ${event} (${when}).`,
    bodyMany: (event: string, when: string) => `You asked for the links to your sign-ups for ${event} (${when}). There is one for each sign-up.`, // (not drawn)
    reference: (ref: string) => `Reference ${ref}`,
    button: 'Your sign-up',
    notYou: 'Didn’t ask for this? You can ignore it. Your link has not changed.',
    small: 'Anyone with this link can open your sign-up, so keep it to yourself.',
    overHeading: 'This event is over',
    over: (event: string, club: string) =>
      `Your link to ${event} stopped working 30 days after the event. The email ${club} sent when you signed up is your copy.`,
  },
} as const;
