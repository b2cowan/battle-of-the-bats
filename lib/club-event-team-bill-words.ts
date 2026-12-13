/**
 * WHAT A HEAD COACH READS WHEN SENDING A PRICED TEAM LIST IS REFUSED (Board Ready Stage 5 Part 5 Session 3, part 1; mig 628).
 * Plain words, the club named; no figure or database term. (not drawn) /marketing to read before release.
 */
import { joinWithAnd, possessive } from './utils';

/** Said once, read in three places (the club window, its refusals, the coach's). */
const GONE = 'This bill isn’t here any more. Close this and look again.';
/** Part 3 (ES070): said the same to the club and the coach. */
const MOVED = 'This bill changed while you had it open. Nothing was recorded. Close this and look again.';
const BILL_TITLE = 'Bill for event tickets';

export const TEAM_BILL_WORDS = {
  /** ES067: the list was sent and billed; changing it comes with part 3, so until then the club is the one to ask. */
  billed: (club: string) => `This list has been sent and ${club} has made the bill for it. To change it, ask ${club}.`,
  /** ES013: the event has no refund words, no way to pay, or no tax rate yet. */
  notReady: (club: string) => `${club} hasn’t finished setting up this event’s price, so the list can’t be sent yet. Ask ${club} to finish it.`,
  /** ES014: the price or tax moved between the page and the send. */
  priceMoved: 'The price changed while you were sending. Look the list over and send it again.',
  /** What the CLUB reads when it cancels an event a team has been billed for (cancel for teams is part 4; until then it says so). */
  cancelBilled: 'A team has been billed for this event, so it can’t be cancelled here yet. Cancelling an event that teams have paid for is coming.',
  /** 2b (/accounting carry-over): Refund and take off the list refuses a team's bill, in the database too (mig 633, ES068). (not drawn) */
  refundBilled: 'This is a team’s bill, so it can’t be refunded or taken off here yet. Refunding a team that has paid is coming.',

  /** Part 2a, the CLUB's side (drawing BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html tabs 1, 2, 5; asks 67 to 70). */
  club: {
    /** Coming due's What column (ask 67): "Year-end banquet tickets". */
    what: (event: string) => `${event} tickets`,
    /** The Ledger's Refund row for money the club gave back on a bill (the bill's own row keeps what the team sent). */
    // dot-join-ok: a Ledger row's What, the word and the bill it came back on, as the refund's own line in the book reads
    refundRow: (bill: string) => `Refunded · ${bill}`,
    refundDetail: 'Given back by the club',
    /** The bill window's title and kicker. */
    title: BILL_TITLE,
    // dot-join-ok: a window's eyebrow, two items (the event and the team), as every club window's eyebrow reads
    eyebrow: (event: string, team: string) => `${event} · ${team}`,
    sub: (ref: string, by: string | null, day: string) => `Reference ${ref}${by ? `, sent by ${by} on ${day}` : `, sent ${day}`}`,
    billed: 'Billed', collected: 'Collected', outstanding: 'Still owing',
    /** The line under Outstanding when the team says it paid. */
    // dot-join-ok: a state chip and its one action, the club bills' own "Sent · …" chip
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
    gone: GONE,
    failed: 'Something went wrong. Try again.',
    /** The received refusals in a bill's words, over the family ones that say "sign-up" (2b; not drawn). */
    say: {
      ended: GONE,
      already: 'This bill is already marked received.',
      notReceived: 'This bill isn’t marked received.',
      /** Part 3 (ES070): the amount to confirm changed while the window was open. (not drawn) */
      moved: MOVED,
    },
    /** The confirm window (tab 2). */
    receive: {
      title: (verb: 'Confirm' | 'Record', amount: string) => `${verb} ${amount} received`,
      lead: (by: string | null, team: string, amount: string, day: string, how: string | null) =>
        `${by ?? `${possessive(team)} coach`} recorded ${amount} sent on ${day}${how ? ` by ${how}` : ''}. It counts as collected once you confirm it arrived.`,
      on: 'Received on',
      how: 'How it came',
      reference: 'Reference',
      referenceHint: (team: string) => `The e-transfer reference or cheque number. It prints on the club’s ledger line and in ${possessive(team)} books. Don’t type a person’s name.`, // Stage 3 Session B (U8)
      whole: (amount: string) => `The whole bill, ${amount}. Part payments can’t be recorded.`,
      tickets: 'Event tickets',
      tax: 'GST/HST collected',
      in: (amount: string) => `${amount} in`,
      lineReads: 'The line reads',
      teamBooks: (team: string) => `${possessive(team)} books`,
      // Stage 3 Session B (U8, drawing tab 6; /marketing 2026-12-12): "Club tab" is a coaches-portal word a club admin won't know.
      teamBooksLine: (amount: string) => `One line, ${amount} out. It shows as Not filed in their books until one of their coaches who handle money files it.`,
      theBill: 'The bill',
      becomes: 'Becomes the Receipt for event tickets',
      coaches: (team: string) => `${possessive(team)} coaches`,
      coachesSee: 'They see it as received in the team’s books', // Stage 3 Session B (U8)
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

  /** Part 2b, the TEAM's side: the Club tab's row and the bill's room (drawing BOARD_READY_STAGE5_P5_DRAWINGS.html tab 4, the
   *  S3P2 drawing tab 5). No Change our list until part 3. (not drawn) = /marketing to read before release. */
  coach: {
    /** The row's sub-line and the room's kicker. */
    kind: BILL_TITLE,
    /** The room's line under the tiles: "14 adults × $40.00, 12 children × $15.00. Includes $85.13 HST (13%)." */
    lineOf: (n: number, noun: string, each: string) => `${n} ${noun} × ${each}`,
    includes: (amount: string, name: string, pct: string) => `Includes ${amount} ${name} (${pct}%).`,
    noun: { adult: ['adult', 'adults'], child: ['child', 'children'], person: ['person', 'people'] } as const,
    /** How the club asked to be paid, quoted (not drawn). */
    howToPay: (club: string, how: string) => `${club} says: “${how}”`,
    /** After We've sent it, before the club confirms (not drawn; the shipped club bill's words, for one payment). */
    sentLine: (day: string, how: string | null, club: string) => `You told ${club} it was sent ${day}${how ? `, by ${how}` : ''}. ${club} confirms it when it arrives.`,
    /** Once the club confirms (not drawn). */
    paidLine: (day: string, how: string | null, club: string) => `Paid ${day}${how ? `, by ${how}` : ''}. ${club} confirmed it.`,
    seeBill: 'See the bill',
    seeReceipt: 'See the receipt',
    /** The We've sent it window's title for one bill (the club bill's says "installment {n}"). (not drawn) */
    /** /legal 2b MUST-FIX: the reference is kept with the club's payment records for the life of the club (walk 659 call 1). */
    referenceHint: 'The e-transfer reference or cheque number, so the club can match it. Don’t type a person’s name.',
    sendTitle: 'Tell the club you’ve sent this bill',
    /** A stale tap or a refused write, in words (the club bill's `coachInstallmentRefusal`, for one bill). (not drawn) */
    refused: {
      received: (club: string) => `${club} has recorded this bill as paid, so it can’t be changed here. If it needs undoing, ask the club.`,
      sent: 'Someone on your team has already told the club this was sent.',
      unsent: 'This bill isn’t marked as sent any more, so there is nothing to take back.',
      /** Part 3: the amount left to send changed while the window was open (a version 2, or another money person's press). (not drawn) */
      moved: MOVED,
      card: 'Choose e-transfer, cash, cheque or other. A card payment isn’t taken for this bill.',
      gone: GONE,
    },
    /** The filing control's consequence line, filed (the club bill's says "Every installment of this bill"). */
    filedWord: 'This bill reports under',
    /** Expenses › "paid a club bill" on a team's bill for event tickets: the same We've sent it, so it says what that does
     *  (the installment line's "shows settled, and the register gets the row" is not true of a bill the club has to confirm). */
    expensesLine: (what: string) => ` ${what} shows as sent on your Club tab. The club confirms it when it arrives.`,
  },

  /** Part 2a, the HEAD COACH's send question (tab 3; ask 71: nothing promised that parts 3 and 4 haven't built). */
  send: {
    ask: (team: string, amount: string) => `Send the list and bill ${team} ${amount}?`,
    adults: (n: number) => `${n} ${n === 1 ? 'adult' : 'adults'}`,
    children: (n: number) => `${n} ${n === 1 ? 'child' : 'children'}`,
    /** "2 adults and 1 child", "3 children": the counts as one phrase (empty when both are 0). */
    counts: (adults: number, children: number) => joinWithAnd([
      ...(adults ? [`${adults} ${adults === 1 ? 'adult' : 'adults'}`] : []), ...(children ? [`${children} ${children === 1 ? 'child' : 'children'}`] : []),
    ]),
    people: (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`,
    times: (each: string) => `× ${each}`,
    total: 'Total',
    includes: (name: string, pct: string) => `Includes ${name} (${pct}%)`,
    /** Owner 2026-12-11 (2b): the head coach learns who sees the bill, since only the team's money people can pay it. */
    due: (day: string, club: string, how: string) => `Due ${day}, on your team’s Club tab, where your team’s money people see it.${how ? ` ${club} says: “${how}”` : ''}`,
    policy: 'Refund policy',
    /** Ask 71: a team's bill can't be moved until part 4, so its fixed line says cancels only (a family's says cancels or moves). */
    fixedLine: (club: string) => `If ${club} cancels this event, it refunds what you paid.`,
    /** Part 3 (drawing tab 7): adds reissue the bill until sign-ups close; take-offs ask the club. */
    stays: (club: string) => `You can add people until sign-ups close. Taking people off asks ${club}.`,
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

  // ══ PART 3 · CHANGE A BILLED LIST (mig 638; drawing BOARD_READY_STAGE5_P5_S3P3_DRAWINGS.html; rulings 76-81) ══════════

  /** The coach's list window on a billed list (tab 1) and its refusals (tab 7). */
  change: {
    newRow: (child: boolean) => (child ? 'New, child' : 'New, adult'),
    offRow: 'Taking off asks the club',
    askedRow: (day: string) => `Asked to take off, ${day}`,
    /** The foot: "28 people, $820.00 once you send." */
    footOnce: (people: string, amount: string) => `${people}, ${amount} once you send.`,
    footOff: (names: string, club: string) => `${names} come off only if ${club} says yes.`,
    footAsked: (n: number, day: string) => `${n} asked to take off, ${day}.`,
    /** 2026-12-13 (/marketing): changes are waiting. States only what is true whether it is adds or take-offs: what the club has now.
     *  Never "your bill stays at": sending a take-off only ASKS the club, so the bill doesn't move on send. The amount is named
     *  only when adds are waiting (a take-off-only foot already shows the current figure). */
    notSentLead: 'Not sent yet.',
    notSent: (club: string, day: string | null, billedAmount: string | null) =>
      `${club} has your list${day ? ` from ${day}` : ''}${billedAmount ? `, billed at ${billedAmount}` : ''}.`,
    headSends: 'A head coach sends the changes.',
    send: 'Send the changes',
    ask: 'Ask the club',
    /** Tab 7: the billed refusal, replaced. */
    closed: (day: string | null, club: string) => `Sign-ups closed${day ? ` on ${day}` : ''}. Ask ${club} to change anyone.`,
    justSent: (name: string | null) => `${name || 'A head coach'} sent this list a moment ago. Close this and look again.`,
    crossed: 'Someone changed this list while you were editing it. Close this and look again.',
    /** ES069: the club moved the event's price after the bill was made, so an add can't join it. (not drawn) */
    priceMoved: (club: string) => `${club} changed this event’s price after your bill was made, so people can’t be added here. Ask ${club} to add them.`,
  },

  /** The Send the changes question (tab 2). */
  changeAsk: {
    adding: (what: string) => `Adding ${what}`,
    takingOff: (n: number) => `Taking ${n} off`,
    names: (names: string) => `${names}.`,
    goesUp: (diff: string, from: string, to: string, version: number, day: string) =>
      `Your bill goes up ${diff}, from ${from} to ${to}, and becomes version ${version}. It’s still due ${day}, on your team’s Club tab.`,
    /** Ask 77: a list whose first send came to $0. */
    firstBill: (team: string, amount: string, day: string) => `This bills ${team} ${amount}, due ${day}.`,
    /** An add that costs nothing (a free price for that kind). (not drawn) */
    noCost: 'Your bill doesn’t change.',
    asks: (club: string, lowers: string) =>
      `That asks ${club}, which decides under its refund policy. They stay on the list and on the bill until it answers. A yes lowers the bill by ${lowers}.`,
    title: (club: string) => `Send the changes to ${club}?`, // (not drawn)
  },

  /** The whole list off a billed team ("We're not coming as a team" once billed). (not drawn: tab 1 names it only) */
  wholeAsk: {
    title: (club: string) => `Ask ${club} to take your whole team off?`,
    body: (club: string, lowers: string) => `Everyone stays on the list and on the bill until ${club} answers. A yes lowers the bill by ${lowers}.`,
    go: 'Ask the club',
  },

  /** The coach's bill room (tab 3) and the Club tab's row. */
  room: {
    /* ⚖ THE ROOM READS IN THE ORDER A COACH ASKS (owner, 2026-12-13, drawing "Club bill window drawings", all five asks as
       recommended): what to do next, what happened, what's on the bill. The version line and the club's yes / no cards became
       dated rows of "What happened"; only a question still OPEN with the club keeps its card (`asked`, below). */
    next: {
      heading: 'What to do next',
      pay: (amount: string, club: string, day: string) => `Pay ${amount} to ${club} by ${day}.`,
      /** The day has passed: say it, never "by" a day that is gone. */
      payLate: (amount: string, club: string, day: string) => `Pay ${amount} to ${club}. It was due ${day}.`,
      waiting: (amount: string, club: string) => `Waiting for ${club} to confirm your ${amount}.`,
      /** A coach who cannot tell the club it was sent reads what is owed, not an instruction (/review 2026-12-13). */
      owed: (amount: string, club: string, day: string) => `${amount} is due to ${club} by ${day}.`,
      owedLate: (amount: string, club: string, day: string) => `${amount} to ${club} was due ${day}.`,
      nothing: 'Nothing to do.',
    },
    history: {
      heading: 'What happened',
      date: 'Date',
      what: 'What happened',
      change: 'Change',
      issued: (club: string, version: number) => `${club} issued the bill (version ${version})`,
      added: (by: string | null, what: string, version: number) => `${by ?? 'Your team'} added ${what} (version ${version})`,
      /** An exempt bill's take-off reissues it lower (a taxable one is a credit note). */
      lowered: (club: string, what: string, version: number) => `${club} took ${what} off (version ${version})`,
      credit: (club: string, who: string, note: string, asked: boolean) => `${club} took ${who} off${asked ? ', as you asked' : ''} (credit note ${note})`,
      asked: (club: string, who: string) => `You asked ${club} to take ${who} off`,
      no: (club: string, who: string, policy: string | null) => `${club} said no to taking ${who} off.${policy ? ` Its refund policy: ${policy}` : ''}`,
      sent: (club: string, amount: string, how: string | null) => `You told ${club} ${amount} was sent${how ? `, by ${how}` : ''}`,
      confirmed: (club: string, how: string | null) => `${club} confirmed your ${how || 'payment'}`,
      recorded: (club: string, how: string | null) => `${club} recorded your ${how || 'payment'}`,
      /** A confirmed payment the club has since given part of back by hand (Refund by hand): the change is what it kept. */
      gaveBack: (club: string, how: string | null, back: string) => `${club} confirmed your ${how || 'payment'} and gave back ${back}`,
      /** The team is overpaid after a credit: the club owes the difference back, by hand, until it gives it. */
      owesBack: (club: string, amount: string) => `${club} owes you ${amount} back`,
      /** The Change column for a row that is still with the club, and for an answer that changed nothing. */
      waiting: 'waiting',
      noChange: 'no change',
      earlier: (n: number) => `Show ${n} earlier`,
      fewer: 'Show fewer',
    },
    /** The fold under What happened: closed, it reads the counts and the total. */
    lines: {
      heading: 'What’s on the bill',
      total: 'Total',
      /** "3 adults and 5 children, $195.00". */
      summary: (counts: string, total: string) => `${counts}, ${total}`,
    },
    asked: {
      title: (club: string, n: number) => `You asked ${club} to take ${n} off`,
      body: (by: string, day: string, names: string, club: string, lowers: string) =>
        `${by} asked on ${day}: ${names}. They stay on the list and on this bill until ${club} answers. A yes lowers it by ${lowers}.`,
      takeBack: 'Take the request back',
    },
    rowAsked: (n: number) => `You asked to take ${n} off`,
    changeList: 'Change our list',
    takeBackAmount: (amount: string) => `Take back the ${amount}`,
    /** The We've sent it window on a bill already part-sent (not drawn). */
  },

  /** The club's side: Teams view, the answer window, Say no, Remove a name (tabs 4, 5). */
  answer: {
    rowAsked: (n: number) => `Asked to take ${n} off`,
    rowAskedPhone: (n: number, day: string) => `Asked to take ${n} off, ${day}`,
    open: 'Answer the request',
    title: (team: string, n: number) => `${team} asked to take ${n} ${n === 1 ? 'person' : 'people'} off`,
    sub: (by: string, day: string) => `Asked by ${by} on ${day}`,
    lowers: (amount: string) => `Lowers the bill by ${amount}`,
    includes: (amount: string, name: string) => `Includes ${amount} ${name}`,
    policy: 'Refund policy on this bill',
    unpaid: (team: string, from: string, to: string, note: string | null) =>
      `Their bill isn’t paid. A yes lowers it from ${from} to ${to}${note ? ` and gives ${team} credit note ${note}` : ''}. Their head coach and money people get one email with your answer.`,
    sent: (by: string | null, sent: string, day: string, to: string, back: string) =>
      `${by ?? 'The team'} told you ${sent} was sent on ${day}. A yes lowers the bill to ${to}. When you confirm the ${sent}, ${back} goes on your Pending refunds list.`,
    received: (paid: string, to: string, back: string) => `They have paid ${paid}. A yes lowers the bill to ${to}, and ${back} goes on your Pending refunds list.`,
    /** A yes that leaves the paid part under the lowered bill: nothing to give back. (not drawn) */
    partPaid: (paid: string, to: string) => `They have paid ${paid}. A yes lowers the bill to ${to}.`,
    sayNo: 'Say no',
    close: 'Close',
    takeOff: (names: readonly string[]) => `Take ${names.length <= 2 ? names.join(' and ') : `${names.length} people`} off the list`,
    done: (team: string) => `Taken off ${possessive(team)} list.`, // (not drawn)
    noAsk: (team: string) => `Say no to ${possessive(team)} request?`,
    noBody: (names: string) => `${names} stay on the list and the bill stays as it is. Their head coach and money people get one email saying no, with your refund policy.`,
    noKeep: 'Not yet',
    noGo: 'Say no',
    noDone: 'Request answered.', // (not drawn)
    gone: 'This request isn’t open any more. Close this and look again.', // (not drawn) ES071
    moved: 'This list changed while you had it open. Nothing was recorded. Close this and look again.', // (not drawn) ES070
    /** Remove a name on a billed list (tab 5). */
    removeBody: (team: string, amount: string, note: string | null, tax: string | null) =>
      `Their spot opens up. ${possessive(team)} bill goes down by ${amount}${note ? ` with credit note ${note}` : ''}${tax ? ` (includes ${tax})` : ''}. The name stays on their list, unticked, marked “Taken off by the club”. Their head coach and money people get one email.`,
    removeFree: (team: string) =>
      `Their spot opens up. The name stays on ${possessive(team)} list, unticked, marked “Taken off by the club”. Their head coach and money people get one email.`,
    refundRow: 'Team list',
    refundWhy: (n: number) => (n > 0 ? `Took ${n} off after paying` : 'Took people off after paying'),
  },

  /** The club's bill window (tab 5) and Confirm received after a version 2. */
  clubBill: {
    sub: (ref: string, version: number, by: string | null, day: string) =>
      `Reference ${ref}${version > 1 ? `, version ${version}` : ''}${by ? `, sent by ${by} on ${day}` : `, sent ${day}`}`,
    credited: 'Credited',
    noteLine: (number: string, day: string, amount: string) => `Credit note ${number}, ${day}: ${amount}`,
    factVersion: (n: number) => `Version ${n}`,
    factVersionLine: (day: string, amount: string, what: string | null) => `${day}, ${amount}${what ? `. ${what}` : ''}`,
    factRequest: 'Request',
    factRequestLine: (n: number, by: string, day: string) => `Asked to take ${n} off, by ${by} on ${day}`, // (not drawn)
    /** Confirm received for what is left after a version 2 (nothing waits). (not drawn) */
    wholeLeft: (amount: string) => `What is left of the bill, ${amount}. Part payments can’t be recorded.`,
    confirmPart: (by: string | null, sent: string, rest: string, version: number, day: string) =>
      `${by ?? 'The team'} told you ${sent} was sent. You confirm the other ${rest} (version ${version}, ${day}) once they send it and it arrives.`,
  },

  /** The team's email and bell when the club answers or takes a name off (ruling 80; /legal S12: who sent it and why, no names). */
  told: {
    yesSubject: (club: string, event: string) => `${club} said yes to your list change: ${event}`,
    noSubject: (club: string, event: string) => `${club} said no to your list change: ${event}`,
    offSubject: (club: string, event: string) => `${club} took someone off your list: ${event}`,
    yesBody: (club: string, n: number, event: string, team: string) =>
      `${club} said yes to taking ${n} ${n === 1 ? 'person' : 'people'} off ${possessive(team)} list for ${event}.`,
    noBody: (club: string, n: number, event: string, team: string) =>
      `${club} said no to taking ${n} ${n === 1 ? 'person' : 'people'} off ${possessive(team)} list for ${event}. They stay on the list and on the bill.`,
    offBody: (club: string, event: string, team: string) => `${club} took 1 person off ${possessive(team)} list for ${event}. Their spot is open again.`,
    lowered: (amount: string, note: string | null) => `Your bill went down by ${amount}${note ? `. Credit note ${note} is below.` : '.'}`,
    // /legal part 3: a fact the product records (the club's Pending refunds list), never a promise of the club's act.
    giveBack: (club: string, amount: string) => `You paid ${amount} more than the new bill. ${club} has it on its Pending refunds list.`,
    policy: (policy: string) => `Its refund policy: “${policy}”`,
    link: 'Open your team’s Club tab',
    because: (club: string, team: string) => `${club} sent this to you because you are a head coach or money person of ${team}.`,
    bellYes: (club: string) => `${club} said yes to your list change`,
    bellNo: (club: string) => `${club} said no to your list change`,
    bellOff: (club: string) => `${club} took someone off your list`,
    bellBody: (event: string) => event,
  },

  /** The club's Needs attention notice for a team's request (not drawn). */
  notice: {
    title: (event: string) => `Asked to take people off: ${event}`,
    body: (team: string, by: string) => `${by} of ${team} asked you to take people off the team’s list. Answer it on the event’s Who’s coming.`,
  },
} as const;
