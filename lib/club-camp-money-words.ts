/**
 * A CAMP'S MONEY — EVERY WORD (Board Ready Stage 7 Session 4; drawing BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tabs 5 to 7 and 9;
 * /legal BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md, /accounting BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md). Drawn words are the drawing's;
 * a line marked "(not drawn)" is this build's and goes through `/marketing` with Session 6's help.
 *
 *   · no email names a child, and no email carries a child's year of birth (/legal MUST 1): "a child on your sign-up";
 *   · a family email never names Stripe; the club's side may;
 *   · the receipt shows money received, never prices; "child care" and "tax receipt" appear nowhere (/legal MUST 5, C15);
 *   · our fee is said before each press, in dollars (/accounting S1 MUST 1).
 * No `server-only` import: the family's page and the club's windows render these.
 */
import { money, ratePct } from './club-event-price';
import { taxInside } from './club-event-price'; // a guard pins the line above to money() and ratePct() only
import { formatRecordDay, formatShortWeekdayDate } from './timezone';
import { joinWithAnd, possessive } from './utils';
import { askLine, backTo, questionsLine, railPlace, type Rail } from './club-event-refund-words';
import type { ReceiptLayout } from './club-event-receipt-words';

/** How a camp payment came in, or went back. */
export type CampMethod = Rail | 'etransfer' | 'cash' | 'cheque' | 'other';
const HOW: Record<CampMethod, string> = { card: 'card', bank_debit: 'bank debit', etransfer: 'e-transfer', cash: 'cash', cheque: 'cheque', other: 'another way' };
export const campHow = (m: CampMethod): string => HOW[m];
const day = (d: string) => formatShortWeekdayDate(d);
const byRail = (r: Rail) => (r === 'card' ? 'card' : 'bank debit');
const place = railPlace;

/** The line families read under the club's refund policy on a camp, kept with each sign-up as they read it. */
export const campFixedRefundLine = (club: string) =>
  `If ${club} cancels this camp or a session, it refunds what you paid for it. If ${club} moves it, ${club} decides under the refund policy above.`;

export const CAMP_MONEY_WORDS = {
  /** The camp window's money setup, once a session has a price. */
  window: {
    how: 'How families pay',
    howHint: 'Families read this on their sign-up page once their child is accepted.', // (not drawn)
    howOnline: 'By card or bank debit on their sign-up page, once their child is accepted.', // (not drawn)
    howOnlineCardOnly: 'By card on their sign-up page, once their child is accepted.', // (not drawn)
    howPlaceholder: 'E-transfer to camps@yourclub.ca, or cash or a cheque at the club office.', // (not drawn)
    closedUntil: 'Families can sign up once', // (not drawn) the foot's line; its reasons are the paid event's
  },
  /** The form, before a family signs up for a priced session (/legal: the club's policy is read before the press). */
  form: {
    policy: (club: string) => `${possessive(club)} refund policy`,
    policyChanged: (club: string) => `${club} changed its refund policy. Read it below, then press Sign up again.`, // (not drawn)
  },
  /** Your sign-up's pills (drawing tab 6). */
  state: {
    paid: 'Accepted · paid', // dot-join-ok: drawn (tab 6)
    clearing: 'Accepted · payment clearing', // dot-join-ok: drawn (tab 6)
    part: (cents: number) => `Accepted · ${money(cents)} paid`, // (not drawn) dot-join-ok: the pill's shape
  },
  pay: {
    title: 'To pay now',
    laterTitle: 'To pay', // (not drawn) nothing is due yet
    deposits: (n: number) => (n === 1 ? 'Deposit' : 'Deposits'),
    now: 'What’s due now', // (not drawn) a session with no deposit is due whole
    everything: 'Everything',
    rest: 'The rest', // (not drawn beside a paid deposit)
    amount: (label: string, cents: number) => `${label}, ${money(cents)}`,
    /** "Week 2, and Week 1 to keep the offer." */
    covers: (accepted: string[], offered: string[]) => {
      const a = joinWithAnd(accepted), o = joinWithAnd(offered);
      return !offered.length ? `${a}.` : !accepted.length ? `${o}, to keep the offer.` : `${a}, and ${o} to keep the offer.`;
    },
    restBy: (cents: number, by: string) => `The rest, ${money(cents)}, by ${day(by)}.`,
    restDue: (by: string) => `Due by ${day(by)}.`, // (not drawn)
    /** The note under each pay button (owner 2026-12-21): what that button's own total holds, as every other family pay
     *  screen says it ("Includes a $X processing fee."). Each rail has its own fee and so its own tax figure. */
    includes: (feeCents: number, taxCents: number, taxName: string | null) => {
      const fee = feeCents > 0 ? `a ${money(feeCents)} processing fee` : '';
      const tax = taxCents > 0 && taxName ? `${money(taxCents)} ${taxName}` : '';
      return fee && tax ? `Includes ${fee} and ${tax}.` : fee || tax ? `Includes ${fee || tax}.` : '';
    },
    go: (cents: number, r: Rail) => `Pay ${money(cents)} by ${byRail(r)}`,
    other: (r: Rail) => `Pay by ${byRail(r)}`,
    otherHint: (r: Rail) => (r === 'bank_debit' ? 'The bank debit fee shows before you pay.' : 'The card fee shows before you pay.'),
    // The public camp page, before signing up (Session 5 second half, owner ruling 2026-12-21, item 8): no amount is known yet.
    feeBefore: 'Paying online adds a processing fee, shown before you pay.',
    bankHow: 'You approve the debit by signing in to your bank. It clears in up to 5 business days, and we email you when it does.', // the event's words
    opening: 'Opening the payment page…',
    cad: 'All amounts are in Canadian dollars.',
    seller: (club: string, address: string | null) => `Sold by ${club}${address ? `, ${address.replace(/\s*\n\s*/g, ', ')}` : ''}.`,
    /** No online payments (drawn: "How to pay" and "Payable to", as paid events). */
    howTitle: 'How to pay',
    payable: (club: string) => `Payable to ${club}`,
    howAsk: (club: string) => `Ask ${club} how to pay.`, // (not drawn) the club wrote no How families pay
    reference: (ref: string) => `Put your reference, ${ref}, with it.`, // (not drawn)
    keepOffer: 'Choose Keep the spot first, then pay.', // (not drawn)
    keepByPaying: 'Pay for this spot to keep it. What’s due is below.', // (not drawn)
    /** Before a family that was moved, unasked, pays the difference: paying takes the new session. (not drawn) */
    fullBack: (club: string, moved: string[]) => `${club} moved ${joinWithAnd(moved)}. If you don’t want that, ask to withdraw before you pay, and you get back everything you’ve paid for ${moved.length > 1 ? 'those places' : 'that place'}.`,
    clearing: (cents: number) => `${money(cents)} by bank debit is on its way. Banks take up to 5 business days.`, // (not drawn)
    elsewhere: 'A payment page is open for this sign-up. Finish there, or wait until it closes and try again.', // (not drawn)
    changed: 'What’s owed changed. Here it is as it is now.', // (not drawn)
    received: (club: string) => `Your last payment reached ${club} but isn’t recorded yet. ${club} will sort it out; don’t pay again.`, // (not drawn)
    couldntOpen: 'The payment page didn’t open. Nothing was charged. Try again in a minute.', // the event's words
    paused: (club: string) => `${club} isn’t taking online payments right now. Try again later, or ask ${club} how to pay.`, // (not drawn)
  },
  /** Back from the payment page. */
  back: {
    paid: (cents: number) => `Your payment of ${money(cents)} went through.`,
    bank: 'Your bank debit has started. It clears in up to 5 business days, and we email you when it does.',
    confirming: 'We’re confirming your payment. This page shows it as soon as it’s done.', // (not drawn)
    left: 'You left before paying, so nothing was charged.',
  },
  /** One child's money on Your sign-up (drawing tab 6). */
  child: {
    receipt: (child: string) => `Receipt for camp fees · ${child}`, // dot-join-ok: drawn (tab 6)
    open: 'Open the receipt',
    fees: 'Camp fees',
    paid: (d: string, m: CampMethod) => `Paid ${formatRecordDay(d)}, ${HOW[m]}`,
    clearing: 'Bank debit clearing', // (not drawn)
    refunded: (d: string) => `Refunded ${formatRecordDay(d)}`, // (not drawn)
    going: 'Refund on its way', // (not drawn)
    clubSends: (club: string) => `${club} is returning this to you`, // (not drawn) a part the club sends itself
    still: 'Still to pay',
  },
  /** Ask to withdraw (drawing tab 6, C11). */
  ask: {
    paidFirst: 'Money was received for this child. Use Ask to withdraw, and the club answers about the refund.', // (not drawn)
    /** One link for the whole sign-up, at the page's foot beside "Sign up another child or session" (owner 2026-12-21). */
    door: 'Ask to withdraw',
    title: 'Who do you want to withdraw?',
    /** Only one child and session can be asked about: nothing to choose, so the card says who. */
    titleOne: (child: string) => `Ask to withdraw ${child}`, // (not drawn)
    row: (child: string, session: string) => `${child}, ${session}`,
    policy: (club: string) => `${possessive(club)} refund policy`,
    /** The club moved them to a dearer session, unasked (owner 2026-12-30): a full refund is promised. (not drawn) */
    fullBack: (club: string, moved: string[]) => `${club} moved ${joinWithAnd(moved)}, so you get back everything you paid for ${moved.length > 1 ? 'those places' : 'that place'}, any card fee included.`,
    fullBackRow: (child: string, session: string) => `${child} to ${session}`,
    fullBackStays: (club: string, stays: string) => `${club} emails you when it’s done. ${stays} until then.`,
    body: (club: string, stays: string) => `${club} decides under its refund policy and emails you its answer. ${stays} until then.`,
    place: (child: string, session: string) => `${child} in ${session}`,
    /** Beside a promised child: whose place the club still decides. */
    bodyRest: (club: string, rest: string[], stays: string) => `For ${joinWithAnd(rest)}, ${club} decides under its refund policy. It emails you its answer. ${stays} until then.`,
    /** "Maya stays in Week 2" */
    stays: (rows: { child: string; session: string }[]) => {
      const byChild = new Map<string, string[]>();
      for (const r of rows) byChild.set(r.child, [...(byChild.get(r.child) ?? []), r.session]);
      const parts = [...byChild].map(([c, s]) => `${c} stays in ${joinWithAnd(s)}`);
      return parts.length ? joinWithAnd(parts) : 'Every child stays as they are'; // (not drawn: nothing ticked yet)
    },
    until: (session: string) => `You can ask until ${session} starts.`,
    keep: 'Keep the sign-up',
    go: (rows: { child: string; session: string }[]) => (rows.length === 1
      ? `Ask to withdraw ${rows[0].child} from ${rows[0].session}`
      : 'Ask to withdraw'), // several: (not drawn)
    choose: 'Tick who you want to withdraw.', // (not drawn)
    open: (club: string, rows: { child: string; session: string }[]) =>
      `You asked to withdraw ${joinWithAnd(rows.map(r => `${r.child} from ${r.session}`))}. ${club} will email you its answer.`, // (not drawn)
    drop: 'Take back the request', // (not drawn)
    declined: (club: string, note: string | null) => `${club} said no to your request.${note ? ` “${note}”` : ''}`, // (not drawn)
    asked: 'Asked. The club will email you its answer.', // (not drawn)
    dropped: 'The request is taken back.', // (not drawn)
  },
  /** The club's Sign-ups and a camp's page (drawing tab 5: the Fee column; tab 2: the band). */
  list: {
    paid: 'Paid',
    paidOf: (paid: number, price: number) => `${money(paid)} of ${money(price)}`,
    owed: (cents: number) => `${money(cents)} owed`,
    late: (cents: number, by: string) => `${money(cents)} owed, due ${day(by)}`,
    clearing: 'Bank debit clearing', // (not drawn)
    paying: 'Paying now', // (not drawn)
    giveBack: (cents: number) => `${money(cents)} to give back`, // (not drawn)
    asksOff: 'Asks to withdraw', // (not drawn)
    markReceived: 'Mark received',
    refund: 'Refund', // (not drawn)
    askHead: (n: number) => (n === 1 ? '1 family asks to withdraw' : `${n} families ask to withdraw`), // (not drawn)
    askBody: 'Open the sign-up to answer.', // (not drawn)
    byHandHead: (n: number) => (n === 1 ? '1 refund to send yourself' : `${n} refunds to send yourself`), // (not drawn)
    byHandBody: 'Send the money, then mark it refunded on the sign-up.', // (not drawn)
    giveBackHead: (n: number) => (n === 1 ? '1 sign-up has money to give back' : `${n} sign-ups have money to give back`), // (not drawn)
    giveBackBody: 'Open the sign-up to refund it.', // (not drawn)
    open: 'Open', // (not drawn)
    collected: 'Collected',
    stillOwed: (cents: number) => `${money(cents)} still owed`,
    // C21 (Session 5 second half): the camp page's line from 7 days before the rest-due day, and its press.
    remindHead: (n: number) => (n === 1 ? '1 family still owes the rest' : `${n} families still owe the rest`),
    remindBody: (by: string, today: string) => (today > by ? `The rest was due ${day(by)}.` : `The rest is due ${day(by)}.`),
    // Said when the button is gone too, so the reason shows (/marketing 2026-12-23).
    remindLast: (on: string, today: string) => (on === today ? 'A reminder went today. You can send another tomorrow.' : `The last reminder went ${day(on)}.`),
    remind: 'Send a reminder',
    remindTitle: 'Send a reminder?',
    remindAsk: (n: number) => `${n === 1 ? 'The family' : `Each of the ${n} families`} still owing gets one email with a link to their sign-up page, which shows what’s left and how to pay.`,
    remindSent: (sent: number, failed: number) => (failed
      ? `A reminder went to ${sent} of ${sent + failed} families. ${failed} didn’t send.`
      : `A reminder went to ${sent === 1 ? '1 family' : `${sent} families`}.`),
    remindToday: 'A reminder already went today. You can send another tomorrow.',
    remindNone: 'No family owes anything on this camp now.',
  },
  /** One sign-up's money, in the club's window (not drawn: the shipped sign-up window's rows). */
  record: {
    title: 'Money',
    loading: 'Loading the money…',
    loadFailed: 'The money on this sign-up didn’t load. Try again.',
    askHead: (rows: string[], d: string) => `Asked ${day(d)} to withdraw ${joinWithAnd(rows)}`,
    askBody: 'You decide under your refund policy. Your answer is emailed to them.',
    answer: 'Answer the request',
    giveBack: (rows: string[], cents: number) => `${money(cents)} was received for ${joinWithAnd(rows)}, no longer in the camp. Refund it, or choose Nothing back.`,
    giveBackWaiting: (rows: string[], cents: number) => `${money(cents)} was received for ${joinWithAnd(rows)}, not in the camp now. Refund it.`,
    giveBackOver: (rows: string[], cents: number) => `${money(cents)} more than the price was received for ${joinWithAnd(rows)}. Refund it.`,
    payments: 'Payments',
    refunds: 'Refunds',
    fees: 'Camp fees',
    received: 'Received',
    owed: 'Still owing',
    onItsWay: 'Bank debit clearing',
    payment: (d: string, m: CampMethod) => (m === 'card' || m === 'bank_debit' ? `${day(d)}. Online, ${HOW[m]}` : `${day(d)}, ${HOW[m]}`),
    paying: 'The family is on the payment page now.',
    by: (who: string) => `Marked received by ${who}`,
    fee: (cents: number, payer: 'family' | 'club') => `${money(cents)} ${payer === 'family' ? 'fee, paid by the family' : 'fee, paid by your club'}`,
    undone: (who: string) => `Undone by ${who}`,
    undo: 'Undo',
    returned: 'Returned by the bank',
    reversed: 'Taken back by the bank',
    refund: (d: string) => `Refunded ${day(d)}`,
    refundGoing: 'Refund on its way',
    refundWaiting: 'Refund waits for the payment to clear',
    refundWaitsDispute: 'Refund waits for the dispute',
    refundByHand: 'To send yourself',
    didntGo: (why: string) => `It couldn’t go back online: ${why}`,
    markRefunded: 'Mark refunded',
    receipts: 'Receipts',
    receipt: (child: string, version: number) => (version > 1 ? `${child}, version ${version}` : child),
    note: (n: string) => `Credit note ${n}`,
    policy: 'Refund policy they read',
  },
  /** Mark received (drawing tab 6). */
  receive: {
    title: (name: string) => `Mark received · ${name}`, // dot-join-ok: drawn (tab 6)
    line: (ref: string, fees: number, received: number) => `${ref} · camp fees ${money(fees)} · received ${money(received)}`, // dot-join-ok: drawn (tab 6)
    all: (cents: number, paidBefore: boolean) => (paidBefore ? `The rest, ${money(cents)}` : `All of it, ${money(cents)}`), // all of it: (not drawn)
    deposits: (cents: number, n: number) => `The ${n === 1 ? 'deposit' : 'deposits'}, ${money(cents)}`, // (not drawn)
    dueNow: (cents: number) => `What’s due now, ${money(cents)}`, // (not drawn) a session with no deposit is in it
    another: 'Another amount',
    anotherHint: (max: number) => `Up to ${money(max)}`,
    amount: 'Amount', // (not drawn)
    on: 'Date received', // drawn "Received on"; the online payments standard's word for every program (owner 2026-12-11)
    how: 'How',
    choose: 'Choose…',
    reference: 'Reference', // the shipped window's
    referenceHint: 'Optional. For an e-transfer, its reference number. Don’t type a person’s name.',
    records: (cents: number, left: number) =>
      `Records ${money(cents)} under Camps and clinics › Camp and clinic fees. ${left > 0 ? `${money(left)} is still owed.` : 'Nothing more is owed.'}`,
    receipt: (child: string, version: number) => (version > 1 ? `${possessive(child)} receipt is reissued as version ${version}.` : `${child} gets a receipt.`),
    receiptMany: 'Each child’s receipt is issued again with this payment on it.', // (not drawn)
    go: (cents: number) => `Mark ${money(cents)} received`,
    goBlank: 'Mark received', // (not drawn)
    cancel: 'Cancel',
    done: 'Marked received.',
    undoTitle: 'Undo Mark received?',
    undoBody: 'Its book entries are voided and stay visible. The amount is owed again, and the receipt is issued again without it.', // (not drawn)
    undoGo: 'Undo it',
    keep: 'Keep it',
    undone: 'Mark received undone.',
  },
  /** Refund, and the answer to Ask to withdraw (paid events' tools, scoped to sessions; the window is not drawn). */
  refund: {
    title: (name: string) => `Refund · ${name}`, // dot-join-ok: the Mark received window's shape
    answerTitle: (name: string) => `Withdraw · ${name}`, // dot-join-ok: the same
    asks: (rows: string[], d: string) => `Asked ${day(d)} to withdraw ${joinWithAnd(rows)}.`,
    which: 'Sessions',
    row: (child: string, session: string) => `${child}, ${session}`,
    held: (cents: number) => `${money(cents)} received`,
    all: (cents: number) => `Everything received, ${money(cents)}`,
    oneAtATime: 'To give back only what you owe them, tick one session at a time.',
    keepAfterClear: 'You can choose Nothing back once their bank debit clears.',
    over: (cents: number) => `What’s over the price, ${money(cents)}`,
    part: 'Another amount',
    partHint: (max: number) => `Up to ${money(max)}`,
    none: 'Nothing back',
    noneHint: 'Your refund policy lets you keep it.',
    amount: 'Amount to refund',
    off: 'Take them off these sessions',
    offHint: 'Their spots go to the next children.',
    policy: 'The refund policy they read',
    goesOnline: (cents: number) => `${money(cents)} goes back the way they paid, newest payment first.`,
    goesByHand: (cents: number) => `${money(cents)} was paid to you directly. Send it yourself, then mark it refunded.`,
    feeKept: 'FieldLogicHQ’s fee and the card fee aren’t returned.',
    feeBack: 'The card fee the family paid goes back too.',
    feeBackFor: (children: string[]) => `The card fee the family paid for ${joinWithAnd([...new Set(children)])} goes back too.`,
    /** A child moved, unasked, to a dearer session (owner 2026-12-30): the family was promised everything back. */
    fullBack: (rows: string[]) => `You moved ${joinWithAnd(rows)}, and the family didn’t ask for it. If they leave, everything received goes back, any card fee included.`,
    fullBackLeast: (least: number) => `At least ${money(least)} goes back.`,
    fullBackNo: (children: string[]) => `To say no for anyone else, close this and use Refund to take ${joinWithAnd([...new Set(children)])} off first.`,
    feeNotYours: 'FieldLogicHQ’s fee and Stripe’s fee aren’t returned to your club.',
    go: (cents: number) => `Refund ${money(cents)}`,
    goBlank: 'Refund',
    goOff: (cents: number) => (cents > 0 ? `Withdraw and refund ${money(cents)}` : 'Withdraw, nothing back'),
    goKeep: 'Keep it, nothing back',
    kept: 'Nothing goes back. The family is emailed.',
    goTakeOff: (cents: number) => (cents > 0 ? `Take off and refund ${money(cents)}` : 'Take off, nothing back'),
    sayNo: 'Say no',
    noTitle: 'Say no to this request?',
    noNote: 'Why, for the family',
    noNoteHint: 'Optional. It goes in their email. Don’t type a child’s name.',
    noGo: 'Say no',
    done: 'Refund started.',
    doneNone: 'Done.',
    answered: 'Answered. The family is emailed.',
    markTitle: (cents: number) => `Mark ${money(cents)} refunded`,
    markOn: 'Sent on',
    markHow: 'How you sent it',
    markNote: 'The family is emailed that you sent it.',
    markNoteTaxable: 'The family is emailed that you sent it, with a credit note once the whole refund is done.',
    markGo: 'Mark refunded',
    marked: 'Marked refunded.',
  },
  /** Refusals on the club's side. */
  check: {
    gone: 'This sign-up changed. Here it is as it is now.',
    cancelled: 'This camp is cancelled.',
    refused: 'Choose a date that isn’t in the future, and how it was paid.',
    refundRefused: 'Choose a date from the day the money was received to today, and how it was sent.',
    tooMuch: (owed: number) => `Only ${money(owed)} is owed.`,
    refundTooMuch: (held: number) => `Only ${money(held)} was received for those sessions.`,
    paying: 'The family is on the payment page now. Try again when they’re done, or in half an hour.',
    amount: 'Enter an amount, like 50.00.',
    pick: 'Choose at least one session.',
    closedYear: 'That date is in a closed fiscal year. Choose a date in an open one.',
    paidOnline: 'This was paid online. Refund it instead.',
    refundBegun: 'A refund has started on this payment, so it can’t be undone.',
    already: 'This payment is already undone.',
    notByHand: 'This refund isn’t one to send yourself.',
    fullBack: 'You moved a child on this sign-up to a session that costs more, and the family didn’t ask for it. If they leave, everything received for them goes back.',
    childPaid: (child: string) => `Money was received for ${child}. Use Refund, so the family gets back what your policy says.`,
    familyPaying: 'This family is on the payment page now. Try again in a few minutes.',
    childPaying: (child: string) => `${possessive(child)} family is on the payment page now. Try again in a few minutes.`,
    moveFull: 'That session is full, and money was received for this child. Choose a session with a spot.',
    switchOff: 'Online payments are off right now, so this can’t be refunded yet.',
    disputed: 'Their bank is disputing this payment. You can refund it once the dispute is decided.',
    noTerms: 'This camp has a price, so it needs your club’s refund policy, mailing address and GST/HST rate before it takes a sign-up. The camp’s page says which is missing.',
  },
  email: {
    because: 'you signed up for this camp',
    /** In the acceptance email of a session with a price: what is owed, never a button to pay (drawing tab 5: "what to pay"). */
    owes: (session: string, owed: number, due: number, by: string | null) => (due < owed && by
      ? `${session} costs ${money(owed)}. The deposit, ${money(due)}, is due now, and the rest by ${day(by)}. Your sign-up page shows how to pay.`
      : `${session} costs ${money(owed)}, due now. Your sign-up page shows how to pay.`),
    /** After the club moves a child or puts them on the waitlist (owner 2026-12-25; `campChangeMoneyLine` picks one). Every price is the
     *  session's own, as the family is charged it; none is a button to pay. (not drawn) */
    change: {
      owes: (session: string, price: number, owed: number, due: number, by: string | null) => `${session} costs ${money(price)}, and ${money(owed)} of it is still owed${
        due >= owed || !by ? ', due now' : due > 0 ? `: ${money(due)} now, and the rest by ${day(by)}` : `, by ${day(by)}`}. Your sign-up page shows how to pay.`,
      back: (session: string, price: number, club: string, cents: number) => `${price > 0
        ? `${session} costs ${money(price)}, ${money(cents)} less than you paid. ${club} owes you the difference`
        : `${session} is free, so ${club} owes you ${money(cents)} back`}. We’ll email you when it’s refunded.`,
      /** The money that covers it is a bank debit still on its way: nothing is owed back until it lands. */
      backClearing: (session: string, price: number, club: string, cents: number) => `${price > 0
        ? `${session} costs ${money(price)}, ${money(cents)} less than your payments` : `${session} is free`}. Your bank payment hasn’t cleared yet. Once it does, ${club} owes you ${money(cents)} back, and we’ll email you when it’s refunded.`,
      settled: (session: string, price: number) => `${session} costs ${money(price)}, and nothing more is owed.`,
      free: (session: string) => `${session} is free, so nothing is owed for it.`,
      ifAccepted: (session: string, price: number) => `${session} costs ${money(price)}. Nothing is owed unless your child is accepted.`,
      ifSpot: (session: string, price: number) => `${session} costs ${money(price)}. Nothing is owed unless your child gets a spot.`,
    },
    /** After a card payment, and when a debit starts and clears. Your copy, and the link the receipts are on. */
    paid: {
      subject: (camp: string) => `Payment received: ${camp}`,
      heading: 'Your payment went through',
      body: (club: string, camp: string, cents: number, r: Rail) => `You paid ${club} ${money(cents)} by ${byRail(r)} for ${camp}.`,
      sessions: (names: string[]) => `It covers ${joinWithAnd(names)}.`,
      fee: (cents: number, r: Rail) => `That includes a ${money(cents)} ${r === 'card' ? 'card' : 'bank debit'} fee.`,
      tax: (cents: number, name: string) => `It includes ${money(cents)} ${name}.`,
      left: (cents: number, by: string | null) => (cents > 0 ? `${money(cents)} is still owed${by ? `, by ${day(by)}` : ''}.` : 'Nothing more is owed.'),
      receipt: 'Your sign-up page has the receipt for each child.',
    },
    clearing: {
      subject: (camp: string) => `Payment clearing: ${camp}`,
      heading: 'Your bank payment is clearing',
      body: (club: string, camp: string, cents: number) =>
        `Your ${money(cents)} bank debit to ${club} for ${camp} has started. Banks take up to 5 business days. We’ll email you when it clears.`,
      ifNot: 'If it doesn’t go through, nothing is taken from your account and the amount is owed again.',
    },
    returned: {
      subject: (camp: string) => `Your bank payment didn’t go through: ${camp}`,
      heading: 'Your bank payment didn’t go through',
      body: (cents: number, camp: string, reason: string | null) =>
        `Your bank returned your ${money(cents)} payment for ${camp}${reason ? `: ${reason}` : ''}. Nothing was taken from your account. Your sign-up stays as it is, and the amount is owed again.`,
    },
    /** A debit taken back after it cleared (a lost card dispute emails no family). */
    takenBack: {
      subject: (camp: string) => `Your bank returned your payment: ${camp}`,
      heading: 'Your bank returned your payment',
      body: (club: string, camp: string, cents: number) =>
        `Your bank returned your ${money(cents)} payment to ${club} for ${camp} after it cleared. Your sign-up stays as it is, and the amount is owed again.`,
    },
    refund: {
      subject: (club: string, camp: string) => `Refund from ${club}: ${camp}`,
      heading: 'Your refund',
      withdrawSubject: (camp: string) => `About your request to withdraw: ${camp}`,
      withdrawHeading: 'Your request to withdraw',
      withdrew: (club: string, n: number) => `${club} took ${n === 1 ? 'a child' : 'the children you named'} on your sign-up off the sessions you asked about.`,
      takenOff: (club: string) => `${club} took a child on your sign-up off a session.`,
      online: (club: string, camp: string, cents: number, r: Rail) => `${club} refunded ${money(cents)} for ${camp}, ${backTo(r)}`,
      byHand: (club: string, camp: string, cents: number, contact: string | null) =>
        `You paid ${club} directly, so ${club} will return ${money(cents)} for ${camp} itself. To arrange it, ${askLine(contact, club)}.`,
      waits: (cents: number) => `${money(cents)} goes back once your bank payment clears.`,
      nothing: (club: string) => `Under ${possessive(club)} refund policy, nothing is refunded.`,
      kept: (club: string, cents: number) => `${club} keeps ${money(cents)} under its refund policy.`,
      page: 'Your sign-up page shows each child’s sessions and money.',
      noteFollows: (camp: string) => `Your refund for ${camp} is complete. This is its credit note.`,
      offSubject: (camp: string) => `About your sign-up for ${camp}`,
      offHeading: 'A change to your sign-up',
      /** The club keeps what it holds for a child who already left (owner 2026-12-24). */
      keptHeading: 'About your payment',
      keptFor: (club: string, cents: number, n: number) => `${club} is keeping ${money(cents)} you paid for ${n === 1 ? 'a child' : 'children'} on your sign-up no longer in the camp.`,
      keptWhy: (club: string) => `Under ${possessive(club)} refund policy, this amount isn’t refunded.`,
      no: (club: string) => `${club} said no to your request to withdraw. Your sign-up stays as it is.`,
      noNote: (club: string, note: string) => `${club} wrote: “${note}”`,
      failedSubject: (camp: string) => `About your refund for ${camp}`,
      failedHeading: (r: Rail) => `Your refund didn’t reach your ${place(r)}`,
      failed: (club: string, camp: string, cents: number, r: Rail, contact: string | null) =>
        `The refund of ${money(cents)} for ${camp} didn’t reach your ${place(r)}. ${club} will return it another way. To arrange it, ${askLine(contact, club)}.`,
      sent: (club: string, camp: string, cents: number, d: string, m: CampMethod) => `${club} returned ${money(cents)} to you for ${camp} on ${formatRecordDay(d)}, by ${HOW[m]}.`,
      noteTitle: (n: string) => `Credit note ${n}`,
    },
    /** A cancelled camp or session, to a family whose money is going back. */
    cancelled: (cents: number) => `What you paid for it, ${money(cents)}, is being refunded, any card fee included.`,
    questions: (contact: string | null, club: string) => questionsLine(contact, club),
    /** C21 (Session 5 second half): Send a reminder, to each family still owing. Their sign-up link only, never an amount or a child. */
    restReminder: {
      // "In full": true for a family with a deposit paid and for one with nothing paid yet (/marketing 2026-12-23).
      subject: (camp: string) => `A reminder about your camp fee: ${camp}`,
      heading: 'A reminder about your camp fee',
      body: (camp: string, by: string, today: string) => (today > by
        ? `The fee for ${camp} was due in full ${day(by)}. Your sign-up page shows what’s left and how to pay.`
        : `The fee for ${camp} is due in full by ${day(by)}. Your sign-up page shows what’s left and how to pay.`),
    },
    /** "Email me my link" after the clean-up (C13). */
    receiptsLink: {
      subject: (camp: string) => `Your receipts for ${camp}`,
      heading: 'Your receipts',
      body: (camp: string) => `Here’s the link to your receipts for ${camp}.`,
      // Session 5 second half (owner ruling 2026-12-21, call 3): a new link stops the one before.
      small: 'Anyone with this link can open your receipts, so keep it to yourself. It works for 30 days, or until you ask for a new one.',
      button: 'Your receipts',
    },
  },
  /** The club's notices: a camp and an amount, never a person. */
  notice: {
    asked: { title: (camp: string) => `A family asks to withdraw from ${camp}`, body: 'Open the sign-up to say yes or no.' },
    paid: (camp: string) => `Camp payment received: ${camp}`,
    unrecorded: (camp: string) => `A payment for ${camp} isn’t recorded`,
    takenBack: { title: (camp: string) => `A bank payment for ${camp} was taken back`, body: (cents: number) => `${money(cents)} was taken back by the bank after it cleared. The family was told, and the amount is owed again.` },
    returned: { title: (camp: string) => `A bank payment for ${camp} was returned`, body: (cents: number) => `${money(cents)} didn’t clear. The family was told, and the amount is owed again.` },
    failed: { title: (camp: string) => `Send a refund for ${camp} yourself`, body: (cents: number, why: string) => `${money(cents)} couldn’t go back online: ${why} The family was told you’ll return it.` },
    inStripe: { title: (camp: string) => `Refunded in Stripe: ${camp}`, body: (cents: number) => `${money(cents)} was refunded from your Stripe dashboard. It’s in your books and on the receipt.` },
    inStripeUnknown: { title: (camp: string) => `A Stripe refund for ${camp} isn’t recorded`, body: (cents: number) => `${money(cents)} was refunded from your Stripe dashboard, but the payment has nothing left to refund here. Check it in Stripe.` },
    left: { title: (camp: string) => `Money to give back: ${camp}`, body: 'A payment arrived for a child who had left the session. Open the sign-up to refund it.' },
    dispute: (camp: string) => `A card payment for ${camp} is disputed`,
    /** A card dispute the club lost (the title is the paid event's): a camp and an amount, never a person, as every line here. */
    disputeLost: (amount: string, day: string) =>
      `The bank took back ${amount} on ${day}. The payment is reversed in your books. Any child it paid for who still has a spot owes again, even if the session is over, unless you cancelled it: open the sign-up to see what’s owed. Don’t refund this payment: the bank has already returned the money, so a refund still waiting on it won’t go. The processing fee isn’t returned, and Stripe’s dispute fee comes out of your Stripe balance.`,
  },
  /** The receipts-only page, once the sign-up is gone (drawing tab 9). */
  receipts: {
    title: 'Your receipts',
    meta: (camp: string, when: string, ref: string) => `${camp}, ${when} · ${ref}`, // dot-join-ok: drawn (tab 9)
    row: (child: string, cents: number) => `Receipt for camp fees · ${child} · ${money(cents)}`, // dot-join-ok: drawn (tab 9)
    open: 'Open the receipt',
    /** Once the name on it is cleared, six years on. */
    child: 'A child on your sign-up', // (not drawn)
    foot: (gone: string | null, until: string) =>
      `${gone ? `The rest of your sign-up was deleted on ${formatRecordDay(gone)}. ` : ''}This link works until ${formatRecordDay(until)}; Email me my link sends a fresh one.`,
  },
  /** The camp's page after it ends (drawing tab 9). */
  ended: {
    line: (d: string) => `This camp ended on ${formatRecordDay(d)}.`,
    need: 'Need your receipt?',
    hint: 'If this email paid for the camp, we send a link to its receipts.',
  },
} as const;

/**
 * What the family owes, or is owed, for the session their child is now in, after the club moved them or put them on the waitlist
 * (owner 2026-12-25). The figures are the database's (mig 683 `club_camp_money`, mig 668 `club_camp_due`), read after the press.
 */
export function campChangeMoneyLine(state: string, m: { session: string; club: string; priceCents: number; heldCents: number; owedCents: number; dueCents: number; restDueOn: string | null;
  /** Some of what is held is a bank debit still on its way. */ clearing: boolean }): string | null {
  const C = CAMP_MONEY_WORDS.email.change;
  if (state === 'accepted') {
    if (m.heldCents > m.priceCents) return (m.clearing ? C.backClearing : C.back)(m.session, m.priceCents, m.club, m.heldCents - m.priceCents);
    if (m.priceCents <= 0) return C.free(m.session);
    if (m.owedCents <= 0) return C.settled(m.session, m.priceCents);
    return m.owedCents === m.priceCents ? CAMP_MONEY_WORDS.email.owes(m.session, m.owedCents, m.dueCents, m.restDueOn) : C.owes(m.session, m.priceCents, m.owedCents, m.dueCents, m.restDueOn);
  }
  if (state !== 'review' && state !== 'waitlist') return null;
  if (m.priceCents <= 0) return C.free(m.session);
  return state === 'review' ? C.ifAccepted(m.session, m.priceCents) : C.ifSpot(m.session, m.priceCents);
}

// ─── The receipt (C15) ───────────────────────────────────────────────────────────────────────────────────────────────

/** One version of a child's receipt, as the database wrote it (mig 668 `club_camp_receipt_issue`). */
export type CampReceiptBody = {
  child: string | null; payer: string | null; camp: string; kind: 'camp' | 'clinic'; overnight: boolean; seller: string; address: string | null; ref: string;
  sessions: { name: string; first: string; last: string; cents: number }[];
  payments: { day: string; method: CampMethod; cents: number }[];
  refunds: { day: string; method: CampMethod; cents: number }[];
  total: number; fee: number; feeTax?: number;
  tax: { name: string; bp: number; number: string | null; cents: number } | null;
};
export type CampReceiptVersion = { version: number; issuedOn: string; totalCents: number; body: CampReceiptBody };
/** A credit note as the database wrote it (mig 669 `club_camp_refund_finish`), by number. */
export type CampNote = {
  number: string; issuedOn: string; amount: number; tax: number; fee: number; feeTax: number; taxName: string | null; taxBp: number | null; taxNumber: string | null;
  payer: string | null; seller: string; ref: string; camp: string;
};

const R = {
  title: 'Receipt for camp fees',
  filename: (ref: string, version: number) => `camp-receipt-${ref}${version > 1 ? `-v${version}` : ''}.pdf`,
  toDate: 'Camp fees received to date',
  paid: 'Total paid',
  paidLessRefunds: 'Total paid, less refunds',
  taxShare: (name: string) => `${name} is worked out once on each whole payment and shared across the children and sessions it covered, so one child's share can differ by a cent from the rate applied to the camp fees alone.`,
  sharedCharge: 'If other children or sessions were paid in the same payment, your card or bank statement shows the combined amount.',
  head: ['Session', '', 'Received'] as [string, string, string], // (not drawn) the shipped table's head row
  reversedNothing: 'Nothing is held on this receipt now.', // (not drawn) every payment went back
};
export const campReceiptFilename = R.filename;

/** "Summer skills camp, day camp" · "Pitching clinic" · "Fall sleepover, overnight camp". */
const campLine = (b: CampReceiptBody) => (b.kind === 'clinic' ? (b.overnight ? `${b.camp}, overnight` : b.camp) : `${b.camp}, ${b.overnight ? 'overnight' : 'day'} camp`);
const span = (first: string, last: string) => (first === last ? formatRecordDay(first) : `${day(first)} to ${formatRecordDay(last)}`);

/** The lines of a credit note, printed under the receipt (one per taxable refund). */
export function campNoteLines(n: CampNote): string[] {
  const pct = n.taxBp != null ? ratePct(n.taxBp) : '';
  const total = n.amount + n.fee;
  return [
    `Credit note ${n.number}`,
    `From ${n.seller}${n.taxNumber ? `, GST/HST number ${n.taxNumber}` : ''}.${n.payer ? ` To ${n.payer}.` : ''} Issued ${formatRecordDay(n.issuedOn)}.`,
    `Amount refunded ${money(total)}, which includes ${money(n.tax + n.feeTax)} ${n.taxName ?? 'GST/HST'} (${pct}%).`,
    ...(n.fee > 0 ? [`Of this, processing fee ${money(n.fee)}.`] : []),
    `Applies to: reference ${n.ref}, ${n.camp}.`,
  ];
}

/**
 * A child's receipt as rows: what the PDF is drawn from (the shipped receipt's own layout). Money received, never prices; the
 * child's name and never a year of birth; each payment on its day; the family's card fee apart. `before`: the version it replaces.
 */
export function buildCampReceipt(v: CampReceiptVersion, before: Pick<CampReceiptVersion, 'version' | 'issuedOn' | 'totalCents'> | null, notes: readonly CampNote[] = []): ReceiptLayout {
  const b = v.body;
  const who = b.payer ? `, ${b.payer}` : '';
  const feeTax = b.tax ? (b.feeTax ?? 0) : 0;
  // One payment and nothing back is said once, up with who paid; more than that is listed after the totals, each on its day.
  const single = b.payments.length === 1 && b.refunds.length === 0 ? b.payments[0] : null;
  const paidAll = b.total + b.fee;
  const closes = b.fee > 0 && paidAll > 0; // no card fee: the camp fees above already are the total
  const history: ReceiptLayout['taxRows'] = [
    ...(single ? [] : b.payments.map(p => ({ label: `Camp fees paid ${day(p.day)}, ${HOW[p.method]}${who}`, amount: money(p.cents) }))),
    ...b.refunds.map(p => ({ label: `Refunded ${day(p.day)}, ${HOW[p.method]}`, amount: `−${money(p.cents)}` })),
  ];
  const under: ReceiptLayout['taxRows'] = [
    // What the camp fees hold, then what was added on top of them, then the one figure the family paid.
    ...(b.tax ? [{ label: `Camp fees include ${b.tax.name} (${ratePct(b.tax.bp)}%)`, amount: money(b.tax.cents) }] : []),
    ...(b.fee > 0 ? [{ label: `Card fee, paid by ${b.payer ?? 'you'}, added on top of the camp fees${feeTax > 0 && b.tax ? `, includes ${money(feeTax)} ${b.tax.name}` : ''}`, amount: money(b.fee) }] : []),
    // Money back is listed before "less refunds" so the reader sees it first; a plain list of payments follows the total.
    ...(b.refunds.length ? history : []),
    ...(closes ? [{ label: b.refunds.length ? R.paidLessRefunds : R.paid, amount: money(paidAll), strong: true }] : []),
    ...(closes && b.tax && feeTax > 0 ? [{ label: `${b.tax.name} in the total paid: ${money(b.tax.cents)} in the camp fees and ${money(feeTax)} in the card fee`, amount: money(b.tax.cents + feeTax) }] : []),
    ...(b.refunds.length ? [] : history),
  ];
  return {
    seller: { name: b.seller, address: b.address, taxLine: b.tax?.number ? `GST/HST number ${b.tax.number}` : null },
    title: R.title,
    subtitle: [`Reference ${b.ref}`, `${v.version > 1 ? 'Reissued' : 'Issued'} ${formatRecordDay(v.issuedOn)}`],
    stamp: v.version > 1 ? `Version ${v.version}` : null,
    keys: [
      ...(b.payer ? [{ label: 'Paid by', value: b.payer }] : []),
      ...(b.child ? [{ label: 'Child', value: b.child }] : []),
      { label: 'Camp', value: campLine(b) },
      ...(single ? [{ label: 'Paid on', value: `${day(single.day)}, ${HOW[single.method]}` }] : []),
    ],
    head: R.head,
    rows: b.sessions.map(s => ({ kind: 'line' as const, label: `${s.name}, ${span(s.first, s.last)}`, price: '', amount: money(s.cents) })),
    total: { label: R.toDate, amount: money(b.total) },
    taxRows: under,
    // "Nothing is held" is only true when the family's card fee went back too; a kept card fee is still money held.
    reversed: v.version > 1 && b.total === 0 && b.fee === 0 ? R.reversedNothing : null,
    lead: before ? `This replaces version ${before.version} of ${formatRecordDay(before.issuedOn)} (${money(before.totalCents)} received to date).` : null,
    notesHeading: b.tax && notes.length ? 'Credit notes' : null,
    notes: b.tax ? notes.map(campNoteLines) : [],
    foot: [
      'All amounts are in Canadian dollars.',
      ...(b.tax && b.tax.cents !== taxInside(b.total, b.tax.bp) ? [R.taxShare(b.tax.name)] : []),
      ...(closes ? [R.sharedCharge] : []),
      `${b.tax ? '' : 'No GST/HST was charged on these fees. '}This is a receipt for camp fees, not a donation receipt. Whether it supports a claim on your tax return is up to you and the CRA.`,
      `Sold by ${b.seller}.`,
    ],
  };
}
