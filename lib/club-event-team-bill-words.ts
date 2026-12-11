/**
 * WHAT A HEAD COACH READS WHEN SENDING A PRICED TEAM LIST IS REFUSED (Board Ready Stage 5 Part 5 Session 3, part 1; mig 628).
 * Plain words, the club named; no figure or database term. (not drawn) /marketing to read before release.
 */
import { possessive } from './utils';

export const TEAM_BILL_WORDS = {
  /** ES067: the list was sent and billed; changing it comes with part 3, so until then the club is the one to ask. */
  billed: (club: string) => `This list has been sent and ${club} has made the bill for it. To change it, ask ${club}.`,
  /** ES013: the event has no refund words, no way to pay, or no tax rate yet. */
  notReady: (club: string) => `${club} hasn’t finished setting up this event’s price, so the list can’t be sent yet. Ask ${club} to finish it.`,
  /** ES014: the price or tax moved between the page and the send. */
  priceMoved: 'The price changed while you were sending. Look the list over and send it again.',
  /** What the CLUB reads when it cancels an event a team has been billed for (cancel for teams is part 4; until then it says so). */
  cancelBilled: 'A team has been billed for this event, so it can’t be cancelled here yet. Cancelling an event that teams have paid for is coming.',

  /** Part 2a, the CLUB's side (drawing BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html tabs 1, 2, 5; asks 67 to 70). */
  club: {
    /** Coming due's What column (ask 67): "Year-end banquet tickets". */
    what: (event: string) => `${event} tickets`,
    /** The bill window's title and kicker. */
    title: 'Bill for event tickets',
    eyebrow: (event: string, team: string) => `${event} · ${team}`,
    sub: (ref: string, by: string | null, day: string) => `Reference ${ref}${by ? `, sent by ${by} on ${day}` : `, sent ${day}`}`,
    billed: 'Billed', collected: 'Collected', outstanding: 'Outstanding',
    /** The line under Outstanding when the team says it paid. */
    sentLine: 'Sent · confirm it',
    total: 'Total',
    includes: (name: string, pct: string) => `Includes ${name} (${pct}%)`,
    line: { adult: 'Adult', child: 'Child', person: 'Ticket' },
    times: (n: number, each: string) => `${n} × ${each}`,
    due: 'Due',
    teamSaysPaid: 'Team says paid',
    teamSaysPaidLine: (day: string, how: string | null, by: string | null) =>
      `${day}${how ? `, by ${how}` : ''}.${by ? ` ${by} told you.` : ''}`,
    received: 'Received',
    receivedLine: (day: string, how: string | null, by: string) => `${day}${how ? `, by ${how}` : ''}.${by ? ` ${by} confirmed it.` : ''}`,
    confirm: 'Confirm received',
    record: 'Record received',
    seeBill: 'See the bill',
    seeReceipt: 'See the receipt',
    openEvent: 'Open the event',
    undo: 'Undo Confirm received',
    gone: 'This bill isn’t here any more. Close this and look again.',
    failed: 'Something went wrong. Try again.',
    /** The confirm window (tab 2). */
    receive: {
      title: (verb: 'Confirm' | 'Record', amount: string) => `${verb} ${amount} received`,
      lead: (by: string | null, team: string, amount: string, day: string, how: string | null) =>
        `${by ?? `${possessive(team)} coach`} recorded ${amount} sent on ${day}${how ? ` by ${how}` : ''}. It counts as collected once you confirm it arrived.`,
      on: 'Received on',
      how: 'How it came',
      reference: 'Reference',
      referenceHint: (team: string) => `The e-transfer reference or cheque number. It prints on the club’s ledger line and on ${possessive(team)} Club tab. Don’t type a person’s name.`,
      whole: (amount: string) => `The whole bill, ${amount}. Part payments can’t be recorded.`,
      tickets: 'Event tickets',
      tax: 'GST/HST collected',
      in: (amount: string) => `${amount} in`,
      lineReads: 'The line reads',
      teamBooks: (team: string) => `${possessive(team)} books`,
      teamBooksLine: (amount: string) => `One line, ${amount} out. It shows Not filed on their Club tab until one of their money people files it.`,
      theBill: 'The bill',
      becomes: 'Becomes the Receipt for event tickets',
      coaches: (team: string) => `${possessive(team)} coaches`,
      coachesSee: 'See it received on their Club tab',
      cancel: 'Cancel',
      busy: 'Recording…',
      done: (amount: string, team: string) => `${amount} from ${team} is recorded.`,
      chooseDay: 'Give the day it came.',
      chooseHow: 'Choose how it came.',
    },
    undoAsk: {
      title: 'Undo Confirm received?',
      body: (club: string, clubLines: number, team: string) =>
        `The book entries, ${possessive(club)} ${clubLines === 1 ? 'one' : 'two'} and ${possessive(team)} one, are voided and stay visible. The receipt reads Bill for event tickets again, and the bill is back in Coming due.`,
      keep: 'Keep it',
      go: 'Undo it',
      done: 'Confirm received undone.',
    },
    /** Who's coming, Teams view (tab 5): the row's one worded action and its Paid line. */
    teams: {
      paid: (day: string) => `Received ${day}`,
      bill: (amount: string) => `Billed ${amount}`,
      owed: (amount: string, day: string) => `Billed ${amount}, due ${day}.`,
    },
  },

  /** Part 2a, the HEAD COACH's send question (tab 3; ask 71: nothing promised that parts 3 and 4 haven't built). */
  send: {
    ask: (team: string, amount: string) => `Send the list and bill ${team} ${amount}?`,
    adults: (n: number) => `${n} ${n === 1 ? 'adult' : 'adults'}`,
    children: (n: number) => `${n} ${n === 1 ? 'child' : 'children'}`,
    people: (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`,
    times: (each: string) => `× ${each}`,
    total: 'Total',
    includes: (name: string, pct: string) => `Includes ${name} (${pct}%)`,
    due: (day: string, club: string, how: string) => `Due ${day}, on your team’s Club tab.${how ? ` ${club} says: “${how}”` : ''}`,
    policy: 'Refund policy',
    /** Ask 71: a team's bill can't be moved until part 4, so its fixed line says cancels only (a family's says cancels or moves). */
    fixedLine: (club: string) => `If ${club} cancels this event, it refunds what you paid.`,
    stays: (club: string) => `Once it’s sent, the list and its bill stay as they are. Ask ${club} about any change.`,
    go: 'Send the list',
    /** The list window's foot on a priced event (drawing tab 3): "26 people, $740.00." then the split and this line. */
    footTotal: (people: string, amount: string) => `${people}, ${amount}.`,
    footOnce: 'Billed once, on your team’s Club tab.',
    footBilled: (day: string) => `Billed. Due ${day}, on your team’s Club tab.`,
    sentBy: (name: string | null, day: string) => `${name ? `${name} sent` : 'Sent'} this list on ${day}.`,
    /** The amber line when something moved while the question was open (nothing was sent). */
    changed: {
      price: (amount: string, tax: string | null) => `The price changed while this was open. Nothing was sent. The list now comes to ${amount}${tax ? `, including ${tax}` : ''}. Check it, then send.`,
      policy: (club: string) => `${club} changed its refund policy while this was open. Nothing was sent. The policy below is the new one: read it, then send.`,
      moved: (club: string, day: string) => `${club} moved the event to ${day} while this was open. Nothing was sent. Check the day, then send.`,
      free: 'The event is free now. Nothing was billed.',
    },
  },
} as const;
