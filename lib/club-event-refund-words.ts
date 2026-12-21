/**
 * MONEY GOING BACK ON A CLUB EVENT — every word a family or a club reads (Board Ready Stage 5 Part 4 Session 4A; drawing
 * https://claude.ai/artifact/WaP46iNY1CMRSPVQMW1S81, rulings 4A-1 to 4A-13). The words are /legal's
 * (docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md items a–m, with its re-check of /marketing's pass) and
 * /accounting's credit note (docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md §3, items 1–7).
 *
 * Rules held here (tests/unit/board-ready-stage5-p4-refund.test.ts):
 *   · a family email never names Stripe and never says "receipt" (/legal MUST 5) — except the receipt's OWN resend email, which lives
 *     in club-event-receipt-words.ts and is allowed to (/legal 4B); "credit note" only in the credit note itself (ruling 4A-2);
 *   · "back the way you paid" only of a card or a bank refund Stripe accepted; a hand payment is returned by the club (MUST 2);
 *   · a card: "Your card company decides when it shows"; a bank: "It takes about 3 business days, and your bank decides when it
 *     shows";
 *   · "Refund on its way" never "pending" on a screen; the club side may name Stripe; "spots", never "places".
 * Pure: no server imports (the club's windows and the emails both read it).
 */
import { money } from './club-event-price';
import { possessive } from './utils';
import { REFUND_STANDS_WORDS } from './online-payment-words';
import { PAY_STATE_WORDS as STATE } from './pay-state-words';

export type Rail = 'card' | 'bank_debit';

/** "card" / "bank account": where a refund goes. "card company" / "bank": who took a payment back. */
export const railPlace = (rail: Rail) => (rail === 'card' ? 'card' : 'bank account');
const railCompany = (rail: Rail) => (rail === 'card' ? 'card company' : 'bank');
const CLEARING_LINE = 'This bank payment is still clearing. You can refund it once it clears.';

/** The back-the-way-you-paid clause (a refund Stripe accepted). */
export const backTo = (rail: Rail) => (rail === 'card'
  ? 'back to the card you paid with. Your card company decides when it shows.'
  : 'back to the bank account you paid from. It takes about 3 business days, and your bank decides when it shows.');
/** {ASK}: write to the club's contact, or contact the club by name (ruling i, 2026-12-12: with no contact the email has no
 *  Reply-To, so "reply to this email" reached no one). */
export const askLine = (contact: string | null, club: string) => (contact ? `write to ${contact}` : `contact ${club}`);
/** {Q}: the payer's questions line (D13; the same sentence as `payerQuestions` on the tournament and house league paths). */
export const questionsLine = (contact: string | null, club: string) => (contact ? `Questions? Write to ${contact}.` : `Questions? Contact ${club}.`);
/** {Q} for a page or a document, where there is no email to reply to (/legal 4B close): nothing when the club has no contact. */
export const questionsOnPage = (contact: string | null) => (contact ? `Questions? Write to ${contact}.` : '');

const methodWord = (m: 'etransfer' | 'cash' | 'cheque' | 'other') =>
  (m === 'etransfer' ? 'E-transfer' : m === 'cash' ? 'Cash' : m === 'cheque' ? 'Cheque' : 'Another way');

/** Stripe's refund failure codes, in words the club reads (/legal h, SHOULD 7). The raw code stays on the record, never shown. */
export function refundFailureWords(code: string | null): string {
  switch (code) {
    case 'insufficient_funds': return 'Your Stripe balance is too low to cover it. Add funds in Stripe, then refund it.';
    case 'expired_or_canceled_card':
    case 'lost_or_stolen_card': return 'The card is closed, so the refund can’t go back to it.';
    case 'charge_for_pending_refund_disputed': return 'The payer’s bank is disputing this payment, so it can’t be refunded. Answer the dispute in Stripe.';
    case 'too_old': return 'This bank payment is more than 180 days old, so Stripe can’t send it back.';
    case 'charge_already_refunded': return 'It was already refunded in Stripe.';
    default: return 'Stripe couldn’t complete the refund.';
  }
}
/** The closed-card clause a family may read (only those two reasons; /legal d). */
const closedClause = (code: string | null) => (code === 'expired_or_canceled_card' || code === 'lost_or_stolen_card' ? ', for example because it was closed' : '');

export const REFUND_WORDS = {
  /** The family's emails (/legal a–d, g, i; f and ask 11 for a payment taken back). `when` is the event's day line. */
  email: {
    because: 'you signed up for this event',
    cancelled: {
      subject: (event: string) => `Cancelled: ${event}`,
      heading: (event: string) => `${event} is cancelled`,
      /** A. Paid by card or bank, refund accepted (/marketing 1: one sentence). */
      refunded: (club: string, event: string, when: string, amount: number, rail: Rail) =>
        `${club} has cancelled ${event} (${when}) and refunded your payment of ${money(amount)} in full, ${backTo(rail)} You don’t need to do anything.`,
      /** A2. A bank debit still clearing at the press (/legal MUST 1). */
      clearing: (club: string, event: string, when: string, amount: number) =>
        `${club} has cancelled ${event} (${when}). Your bank payment of ${money(amount)} is still clearing. If it goes through, it will be refunded in full, ${backTo('bank_debit')} If it doesn’t go through, nothing is taken from your account.`,
      /** B. Paid the club directly. */
      direct: (club: string, event: string, when: string, amount: number, contact: string | null) =>
        `${club} has cancelled ${event} (${when}). You paid ${club} directly, so ${club} will return the ${money(amount)} you paid. To arrange it, ${askLine(contact, club)}.`,
      /** B'. A card or bank refund Stripe refused at the press (/legal re-check 6). */
      refused: (club: string, event: string, when: string, amount: number, rail: Rail, contact: string | null) =>
        `${club} has cancelled ${event} (${when}). ${club} couldn’t send your refund of ${money(amount)} back to your ${railPlace(rail)}, so ${club} will return the money another way. To arrange it, ${askLine(contact, club)}.`,
      /** C. Held, unpaid. */
      held: (club: string, event: string, when: string, contact: string | null) =>
        `${club} has cancelled ${event} (${when}). Nothing is owed. If you have already paid ${club}, ${askLine(contact, club)}.`,
      /** A payment the bank or card company took back before the cancel: nothing for the club to refund (ask 11's words). */
      takenBack: (club: string, event: string, when: string, rail: Rail) =>
        `${club} has cancelled ${event} (${when}). Your ${railCompany(rail)} took back your payment, so there’s nothing for ${club} to refund.`,
      /** Session 4B: everything it paid had already gone back (part refunds), so nothing moves now. */
      refundedBefore: (club: string, event: string, when: string) =>
        `${club} has cancelled ${event} (${when}). Everything you paid has already been refunded, so there’s nothing more to send back.`,
      /** Online payments Stage 1 Session B (O0-1, H1; /legal Session B item 1): the payment is disputed, so its refund waits for the
       *  decision. Where the refund stands only: never a reason, deadline or evidence (rule j). A refund that goes out after a win is
       *  told by the ordinary "refunded" email (emailIfOwed); a loss sends nothing more. */
      // Session B2 (/review item 6): `amount` is the refund, which is less than the payment after a part refund, so the sentence
      // names the refund, never "your payment of $X … in full".
      waitsForDispute: (club: string, event: string, when: string, amount: number, rail: Rail) =>
        `${club} has cancelled ${event} (${when}). A dispute of your payment is open with your ${railCompany(rail)}, so your refund of ${money(amount)} waits until it is decided. That can take weeks. If the decision goes ${possessive(club)} way, ${club} will send the refund ${backTo(rail)} If it goes your way, you keep the money your ${railCompany(rail)} returned, and no refund follows.`,
      /** Session B2 (owner ruling 2026-12-12 item 8; /marketing, /legal B2 review): a won dispute sent this sign-up's cancel refund
       *  after the club had put the event back on. The sign-up ended with the cancel and stayed off the list. */
      putBackSubject: (event: string) => `Your refund: ${event}`,
      putBackHeading: (event: string) => `Your refund for ${event}`,
      refundedPutBack: (club: string, event: string, when: string, amount: number, rail: Rail) =>
        `${club} cancelled ${event} (${when}) and has since put it back on. Your sign-up ended when it was cancelled, so you’re not on the list. ${club} has now refunded ${money(amount)}, ${backTo(rail)} You don’t need to do anything.`,
      refusedPutBack: (club: string, event: string, when: string, amount: number, rail: Rail, contact: string | null) =>
        `${club} cancelled ${event} (${when}) and has since put it back on. Your sign-up ended when it was cancelled, so you’re not on the list. ${club} couldn’t send your refund of ${money(amount)} back to your ${railPlace(rail)}, so ${club} will return the money another way. To arrange it, ${askLine(contact, club)}.`,
      directPutBack: (club: string, event: string, when: string, amount: number, contact: string | null) =>
        `${club} cancelled ${event} (${when}) and has since put it back on. Your sign-up ended when it was cancelled, so you’re not on the list. You paid ${club} directly, so ${club} will return the ${money(amount)} you paid. To arrange it, ${askLine(contact, club)}.`,
    },
    takenOff: {
      refundedSubject: (event: string) => `Refunded and taken off the list: ${event}`,
      subject: (event: string) => `Taken off the list: ${event}`,
      heading: 'Your sign-up was taken off the list',
      refunded: (club: string, event: string, amount: number, rail: Rail) =>
        `${club} has taken your sign-up for ${event} off the list and refunded your payment of ${money(amount)} in full, ${backTo(rail)}`,
      direct: (club: string, event: string, amount: number, contact: string | null) =>
        `${club} has taken your sign-up for ${event} off the list. You paid ${club} directly, so ${club} will return the ${money(amount)} you paid. To arrange it, ${askLine(contact, club)}.`,
      refused: (club: string, event: string, amount: number, rail: Rail, contact: string | null) =>
        `${club} has taken your sign-up for ${event} off the list. ${club} couldn’t send your refund of ${money(amount)} back to your ${railPlace(rail)}, so ${club} will return the money another way. To arrange it, ${askLine(contact, club)}.`,
      /** Ruling 4A-11: a sign-up whose payment was taken back, taken off with nothing to refund. */
      takenBack: (club: string, event: string, amount: number, day: string, rail: Rail) =>
        `${club} has taken your sign-up for ${event} off the list. Your ${railCompany(rail)} took back your payment of ${money(amount)} on ${day}, so there’s nothing for ${club} to refund.`,
      /** Session 4B (/accounting MUST 5): everything it paid had already gone back, so the take-off moves no money. */
      nothing: (club: string, event: string) =>
        `${club} has taken your sign-up for ${event} off the list. Everything you paid has already been refunded, so there’s nothing more to send back.`,
    },
    backOn: {
      subject: (event: string) => `Back on: ${event}`,
      heading: (event: string) => `${event} is back on`,
      /** A standing paid sign-up (/legal c). Free and held ones keep the shipped back-on body. */
      paid: (club: string, event: string, when: string, contact: string | null) =>
        `${club} has put ${event} back on (${when}). Your sign-up and your payment stay as they are, so no refund is coming. If you can’t come, ${askLine(contact, club)}.`,
    },
    /** A refund Stripe accepted, then failed (/legal d, MUST 7; /marketing 4 heading). */
    didntReach: {
      subject: (event: string) => `About your refund for ${event}`,
      heading: (rail: Rail) => `Your refund didn’t reach your ${railPlace(rail)}`,
      body: (club: string, event: string, amount: number, rail: Rail, code: string | null, contact: string | null) =>
        `The refund of ${money(amount)} for ${event} didn’t reach your ${railPlace(rail)}${closedClause(code)}. ${club} will return it another way. To arrange it, ${askLine(contact, club)}.`,
    },
    /** A refund the club made in its own Stripe account (/legal g, /marketing 5; ruling 4A-3). */
    fromStripe: {
      subject: (club: string, event: string) => `Refund from ${club}: ${event}`,
      whole: (club: string, event: string, amount: number, rail: Rail) =>
        `${club} has refunded your payment of ${money(amount)} for ${event} in full, ${backTo(rail)} Your sign-up is off the list and your spots went back.`,
      part: (club: string, event: string, amount: number, total: number, rail: Rail) =>
        `${club} has refunded ${money(amount)} of the ${money(total)} you paid for ${event}, ${backTo(rail)} Your sign-up stays as it is.`,
    },
    /** A bank debit taken back after it cleared (/legal f, /marketing 3). The lost card dispute emails no family (/legal j). */
    takenBack: {
      subject: (event: string) => `Your bank returned your payment: ${event}`,
      body: (club: string, event: string, amount: number, day: string, contact: string | null) =>
        `Your bank returned your ${money(amount)} payment to ${club} for ${event} on ${day}, after it cleared. ${club} has been told and decides what happens to your sign-up. Until then, it stays as it is. If you think this was a mistake, or you want to sort it out, ${askLine(contact, club)}.`,
      /** Stage 1 Session B (/legal Session B SHOULD 4): the event was already cancelled and its refund waited, so it was voided. */
      cancelled: (club: string, event: string, amount: number, day: string, contact: string | null) =>
        `Your bank returned your ${money(amount)} payment to ${club} for ${event} on ${day}, after it cleared. ${club} has cancelled the event, so there’s nothing for ${club} to refund. If you have questions, ${askLine(contact, club)}.`,
    },
    /** The credit note in the refund email (ruling 4A-2; /accounting §3 items 1–7; SOR/91-44 s.3). */
    creditNote: {
      heading: (number: string) => `Credit note ${number}`,
      keep: 'This email is your credit note. Keep it.',
      follows: 'Your credit note follows in a second email once the refund goes through.',
      subject: (number: string, event: string) => `Credit note ${number}: ${event}`,
      seller: (club: string, gst: string) => `From ${club}, GST/HST number ${gst}.`,
      to: (payer: string) => `To ${payer}.`,
      issued: (day: string) => `Issued ${day}.`,
      credited: (amount: number, tax: number, taxName: string, ratePct: string) =>
        `Amount refunded ${money(amount)}, which includes ${money(tax)} ${taxName} (${ratePct}%).`,
      fee: (fee: number, feeTax: number, taxName: string) =>
        // /accounting 4B SHOULD 1: the fee is part of the amount above, said so.
        (feeTax > 0 ? `Of this, processing fee ${money(fee)}, which includes ${money(feeTax)} ${taxName}.` : `Of this, processing fee ${money(fee)}.`),
      appliesTo: (ref: string, event: string, eventDay: string, paidOn: string | null) =>
        `Applies to: reference ${ref}, ${event}, ${eventDay}${paidOn ? `, paid ${paidOn}` : ''}.`,
      /** Session 4B Session 2 (tab 6; /accounting 4B SHOULD 3): a note issued after a move names the day it is now held. */
      eventDay: (day: string, movedFrom: string | null) => (movedFrom ? `${day} (moved from ${movedFrom})` : day),
      stands: (amount: number) => `Still paid after this credit: ${money(amount)}.`,
    },
  },

  /** The club's windows (/legal l, m; /marketing 7, 12, 14; ruling 4A-13: Cancel and refund is red). */
  club: {
    cancel: {
      title: (event: string) => `Cancel “${event}” and refund what was paid?`,
      head: { who: 'Sign-ups', paid: 'Paid', what: 'What happens' },
      rows: {
        online: (n: number) => `${n} paid by card or bank`,
        direct: (n: number) => `${n} paid you directly`,
        held: (n: number) => `${n} held`,
        clearing: (n: number) => `${n} still clearing`,
        // Stage 1 Session B (O0-1; DRAFT for /marketing): a payment the payer's bank is disputing.
        disputed: (n: number) => `${n} disputed by the bank`,
      },
      what: {
        online: 'Refunded the way they paid',
        direct: 'You send it back. Goes on your Pending refunds list.',
        held: 'Ended, nothing to refund',
        clearing: 'Refunded when each clears',
        disputed: 'Refund waits for the dispute. Goes out by itself if you win.',
      },
      fees: (n: number, fees: number) =>
        `Stripe’s fee and FieldLogicHQ’s fee on ${n === 1 ? 'this payment' : `these ${n} payments`} aren’t returned to you: ${money(fees)}. If families paid the processing fee, their refund includes it, and you still carry the cost.`,
      balance: (amount: number) =>
        `Refunds come out of your Stripe balance, even after the money has been paid out to your bank account. Make sure it can cover ${money(amount)}, or add funds in Stripe first.`,
      /** Session B2 (/accounting Session B NOTE, ruled 2026-12-12 item 4; /marketing): the held refunds need cover too if won. */
      disputedBalance: (n: number, amount: number) =>
        `If you win ${n === 1 ? 'the dispute' : 'the disputes'}, ${n === 1 ? 'that refund' : 'those refunds'} of ${money(amount)} also ${n === 1 ? 'comes' : 'come'} out of your Stripe balance, so leave room for ${n === 1 ? 'it' : 'them'}.`,
      dayPassed: 'This event’s day has passed. Cancelling refunds every payment, even for people who came.',
      emails: (n: number) => `Each of the ${n} sign-ups gets one email that it’s cancelled and what comes back.`,
      keep: 'Keep it',
      go: (amount: number) => (amount > 0 ? `Cancel and refund ${money(amount)}` : 'Cancel the event'),
    },
    /** After the press (/legal l, /marketing 14): each line only when its count is above zero. */
    cancelled: {
      title: (event: string) => `${event} is cancelled`,
      refunded: (n: number, amount: number) => `${n} refunded to cards and bank accounts: ${money(amount)}`,
      couldnt: (n: number, amount: number) => `${n} ${n === 1 ? 'refund' : 'refunds'} couldn’t be made: ${money(amount)}. ${n === 1 ? 'It’s' : 'They’re'} on your Pending refunds list.`,
      onItsWay: (n: number) => `${n} ${n === 1 ? 'refund' : 'refunds'} on ${n === 1 ? 'its' : 'their'} way. Stripe hasn’t finished ${n === 1 ? 'it' : 'them'}. We’ll tell you if one fails.`,
      direct: (n: number, amount: number) => `${n} paid you directly: ${money(amount)}. On your Pending refunds list.`,
      clearing: (n: number, amount: number) => `${n} bank ${n === 1 ? 'payment is' : 'payments are'} still clearing: ${money(amount)}. Each is refunded when it clears.`,
      held: (n: number) => `${n} held ${n === 1 ? 'sign-up' : 'sign-ups'} ended.`,
      // Stage 1 Session B (O0-1; DRAFT for /marketing).
      waitsForDispute: (n: number, amount: number) =>
        `${n} ${n === 1 ? 'refund waits' : 'refunds wait'} for a dispute: ${money(amount)}. ${n === 1 ? 'It goes' : 'Each goes'} out by itself if you win. If you lose, the bank has already paid that money back and no refund goes.`,
      emailed: (n: number) => `All ${n} sign-ups were emailed.`,
      // /legal after-build N3: nothing retries a notice the provider refused, so the line never promises it.
      notEmailed: (n: number) => `${n} ${n === 1 ? 'email' : 'emails'} didn’t send. Those sign-up pages show the event as cancelled and where the refund stands.`,
    },
    takeOff: {
      cardTitle: (name: string, amount: number) => `Refund ${possessive(name)} ${money(amount)} and take the sign-up off the list?`,
      directTitle: (name: string) => `Take ${possessive(name)} sign-up off the list?`,
      takenBackTitle: (name: string) => `Take ${possessive(name)} sign-up off the list?`,
      card: (amount: number, fee: number) =>
        `${money(amount)} goes back to the card they paid with, and they get one email saying so.${fee > 0 ? ` This includes the ${money(fee)} processing fee they paid.` : ''} Stripe’s fee and FieldLogicHQ’s fee on this payment aren’t returned to you.`,
      bank: (amount: number, fee: number) =>
        `${money(amount)} goes back to the bank account they paid from, and they get one email saying so. A bank refund takes about 3 business days.${fee > 0 ? ` This includes the ${money(fee)} processing fee they paid.` : ''} Stripe’s fee and FieldLogicHQ’s fee on this payment aren’t returned to you.`,
      clearing: CLEARING_LINE,
      direct: (amount: number, method: 'etransfer' | 'cash' | 'cheque' | 'other', club: string) =>
        `They paid you ${money(amount)} directly, ${method === 'other' ? 'another way' : `by ${methodWord(method).toLowerCase()}`}. This sign-up comes off the list now, and they get one email saying ${club} will return the money. The ${money(amount)} goes on your Pending refunds list. Press Mark refunded there once you have sent it.`,
      takenBack: (amount: number) =>
        `The bank or card company took back ${money(amount)}, so there’s nothing to refund. The family gets one email saying the sign-up came off the list.`,
      // Mig 586 (rulings 3 and 7 of 2026-12-02): the answers go now; the names stay, under Refunded (or Taken off when there was
      // nothing to refund), until the event's sign-ups are removed.
      names: (where: 'Refunded' | 'Taken off') =>
        `The answers on this sign-up are deleted now and can’t be brought back. The names and contact details stay under ${where} until this event’s sign-ups are removed.`,
      kept: (name: string) => `${possessive(name)} name, email and the payment stay in your books under Club events.`,
      keep: 'Keep it',
      go: 'Refund and take off the list',
      goDirect: 'Take off the list',
      /** Two or more still coming: the door says it takes the whole sign-up, so it can't be read as a one-person action (owner 2026-12-04). */
      goEveryone: 'Refund everyone and take off the list',
      goDirectEveryone: 'Take everyone off the list',
      /** Session 4B (/accounting MUST 5): everything it paid already went back, so the take-off moves no money. */
      nothingTitle: (name: string) => `Take ${possessive(name)} sign-up off the list?`,
      nothingBody: 'Everything they paid was already refunded, so no money moves. They get one email saying the sign-up came off the list.',
    },
    /** Refund by hand (ruling 4A-10), the Mark refunded window (ruling 9), and the rows' lines (/legal re-check 8). */
    byHand: {
      title: 'Pending refunds',
      /** Stage 3 Session B (U8, drawing tab 6; /marketing 2026-12-12): the plain line under the title. */
      line: 'Refunds that haven’t gone back yet. Where the club sends the money itself, by e-transfer, cash or cheque, send it, then open the row and choose Mark refunded.',
      count: (n: number, amount: number) => `${n} to do, ${money(amount)}`,
      head: { who: 'Sign-up', paid: 'Paid', how: 'How', why: 'Why' },
      whyDirect: 'Paid you directly',
      whyFailed: (code: string | null) => refundFailureWords(code),
      onItsWay: (rail: Rail) => (rail === 'bank_debit'
        ? `${STATE.refundOnItsWay}. A bank refund takes about 3 business days. Stripe hasn’t finished it. Check your Stripe dashboard before you send the money another way.`
        : `${STATE.refundOnItsWay}. Stripe hasn’t finished it. Check your Stripe dashboard before you send the money another way.`),
      /** Stage 1 Session B (O0-1, H1 ruled 2026-12-11): a refund held while the payer's bank disputes the payment. */
      waitsForDispute: 'The payer’s bank is disputing this payment. If you win, the refund goes out by itself. If you lose, the bank has already paid them back and no refund goes.',
      mark: 'Mark refunded',
      markDone: 'Marked refunded.',
      /** /legal 4B Session 1 close: the credit note's email didn't go; the receipt's resend carries it whole. */
      markDoneNotEmailed: (name: string) =>
        `Marked refunded. ${name} wasn’t emailed the credit note. Open the receipt on this sign-up and press Email the receipt to the family.`,
      markTitle: (name: string, amount: number) => `Mark ${possessive(name)} ${money(amount)} refunded`,
      day: 'Date refunded',
      how: 'How',
      amountHint: 'The whole amount for this sign-up.',
      /** Session 4B: a withdrawal's refund, or a part refund, is only a part of what the sign-up paid. */
      amountHintPart: 'Just this refund, not the whole payment.',
      marked: (by: string, on: string, method: 'etransfer' | 'cash' | 'cheque' | 'other') => `Marked refunded by ${by} on ${on}, ${methodWord(method).toLowerCase()}.`,
      close: 'Close',
    },
    pills: { refunded: 'Refunded', onItsWay: STATE.refundOnItsWay, byHand: 'Refund by hand',
      /** D8 (Stage 2): one state, two causes, said by the rail — a bank debit returned, or a card payment lost to a dispute. */
      takenBack: (rail: Rail | null) => (rail === 'bank_debit' ? STATE.returnedByBank : STATE.takenBack),
      clearing: 'Refund when it clears',
      /** H1 (ruled 2026-12-11): pending, never asked of Stripe, and a dispute that blocks refunds is open on the payment. */
      waitsForDispute: 'Refund waits for the dispute' },
    takenBack: {
      line: (rail: Rail | null) => (rail === 'bank_debit'
        ? 'The bank returned this payment after it cleared. It’s reversed in your books.'
        : 'The bank took this payment back, and the club lost the dispute. It’s reversed in your books.'),
      receivedAgain: (by: string, on: string) => `Paid again: marked received by ${by} on ${on}.`,
      takeOff: 'Take off the list',
    },
    say: {
      nothing: 'This sign-up has nothing to refund.',
      clearing: CLEARING_LINE,
      gone: 'This sign-up is no longer on the list.',
      notByHand: 'This refund isn’t on your Pending refunds list any more.',
      inStripe: 'Stripe already has a refund of this payment. Check it in your Stripe dashboard first.',
      refused: 'Check the date and how it was sent.',
      already: 'This event is already cancelled.',
      notCancelled: 'This event isn’t cancelled.',
      begun: 'A refund of this payment has begun, so it can’t be undone.',
      // Online payments, one standard, Stage 0 (B8): the switch's refusal, house league's sentence; unifying the three is Stage 2.
      switchOff: 'Online payments aren’t available right now. Refund it in Stripe.',
      switchOffCancel: 'Online payments aren’t available right now, so this event’s card and bank refunds can’t be sent. Try again later.',
      // Stage 0 (B7): the shared dispute sentence (DISPUTE_WORDS.noRefund), with what is disputed said first.
      // Take off and a withdrawal's yes still refuse while disputed. Cancel goes ahead and holds that refund (Stage 1 Session B, O0-1).
      disputed: 'The bank is disputing this payment. No refund while the dispute is open: Stripe has already taken the money back, and a refund on top would pay the family twice.',
    },
  },

  /** The events group's notices (owners included; Stage 1 N1) (/legal d, f, g, h, j; /marketing 9; never an attendee, never a card's last four). */
  notice: {
    failedTitle: (name: string, event: string, rail: Rail) => `${possessive(name)} refund for ${event} didn’t reach the ${railPlace(rail)}`,
    failedBody: (amount: number, refused: boolean) =>
      `${money(amount)} ${refused ? 'couldn’t be sent' : 'came back'}. This sign-up is on your Pending refunds list. Send the money another way, then press Mark refunded.`,
    slowTitle: (name: string, event: string) => `${possessive(name)} refund for ${event} isn’t finished yet`,
    slowBody: (amount: number) =>
      `Stripe hasn’t finished refunding ${money(amount)}. Refunds come out of your Stripe balance; if it’s low, add funds in Stripe. Don’t send the money another way while Stripe is still refunding it.`,
    lateSlowTitle: (event: string) => `A late payment for ${event} still isn’t refunded`,
    lateSlowBody: (amount: number, spots: number, day: string) =>
      `A payment of ${money(amount)} for ${spots} ${spots === 1 ? 'spot' : 'spots'} arrived after the spots were released. We started refunding it on ${day} and Stripe still hasn’t finished it. Open the payment in your Stripe dashboard. If its refund is pending, wait. If it failed or isn’t there, refund the payment in full yourself. No sign-up was made.`,
    takenBackTitle: (name: string, event: string) => `${possessive(name)} bank payment for ${event} was returned after it cleared`,
    takenBackBody: (amount: number, day: string) =>
      `The bank returned ${money(amount)} on ${day}. The payment is reversed in your books. The sign-up stays on the list, no longer marked paid. Press Take off the list, or leave it and press Mark received if the family pays you another way. The processing fee on it isn’t returned, and Stripe may charge a fee of its own.`,
    lostTitle: (event: string) => `A dispute over a payment for ${event} was lost`,
    disputeLostBody: (amount: string, day: string, name: string | null, ref: string) =>
      `The bank took back ${amount} on ${day} (reference ${ref}). The payment is reversed in your books. ${name ? `${possessive(name)} sign-up` : 'The sign-up'} is still on the list and is no longer marked paid. Take it off the list, or leave it and press Mark received if the family pays you another way. Don’t refund this payment: the bank has already taken the money back. The processing fee isn’t returned, and Stripe’s dispute fee comes out of your Stripe balance.`,
    /** Stage 1 Session B (O0-1; /marketing, /legal Session B item 3): the loss came while the club's refund of it waited (a cancel, a
     *  take-off), so that refund was cancelled, never sent, and the sign-up is off the list. A later win reopens it (mig 634). */
    disputeLostWaitedBody: (amount: string, day: string, name: string | null, ref: string) =>
      `The bank took back ${amount} on ${day} (reference ${ref}). The payment is reversed in your books. The refund that was waiting for the dispute didn’t go, because the bank has already paid the payer back. ${name ? `${possessive(name)} sign-up` : 'The sign-up'} is off the list. If you later win the dispute, the payment is put back and the refund goes out by itself. The processing fee isn’t returned, and Stripe’s dispute fee comes out of your Stripe balance.`,
    /** Stage 1 Session B (/legal Session B SHOULD 4; DRAFT for /marketing): a cleared bank debit taken back after the club cancelled,
     *  while its refund waited. That refund was voided with it (mig 634); the sign-up is off the list. */
    takenBackCancelledBody: (amount: number, day: string) =>
      `The bank returned ${money(amount)} on ${day}. The payment is reversed in your books. The refund that was waiting won’t go out: the bank has already paid the family back. The sign-up is off the list. The processing fee on it isn’t returned, and Stripe may charge a fee of its own.`,
    fromStripeTitle: (event: string) => `A refund made in Stripe was added to ${event}`,
    // /legal 4B Session 1 close: "was emailed" only when it was; otherwise the club is told where the credit note can be sent from.
    fromStripeBody: (amount: number, name: string, day: string, note: boolean, ended: boolean, emailed: boolean) =>
      `A refund of ${money(amount)} was made in Stripe on ${day} for ${possessive(name)} payment. We added it to your books under Club events${note ? ', with a credit note' : ''}. ${ended ? 'The sign-up ended and its spots went back.' : 'The sign-up stays on the list.'} ${
        emailed ? 'The family was emailed.' : `The family wasn’t emailed${note ? ' the credit note' : ''}. Open the receipt on this sign-up and press Email the receipt to the family.`}`,
    fromStripeUnbookedTitle: 'A refund made in Stripe wasn’t added to your books',
    /** Why a refund made in Stripe wasn't booked (/legal after-build N4: "no record of" only when there is none). */
    fromStripeUnbooked: (amount: number, why: string) => `${money(amount)} was refunded in Stripe ${
      why === 'taken_back' ? 'on a payment the bank or card company had already taken back'
        : why === 'already_refunding' ? 'on a payment you’re already refunding here. Check in Stripe that the family isn’t refunded twice'
          : why === 'more_than_paid' ? 'for more than is left of the payment'
            : 'on a payment we have no record of'}. Nothing was changed in your books.`,
    // Online payments, one standard, Stage 1 (B13/D2, N1: pinned; DRAFT for /marketing). A bank debit that didn't go through while it
    // cleared: the family's email says the same (the failed-debit email: spots released, nothing owed). Names the contact only.
    debitReturnedTitle: (name: string, event: string) => `${possessive(name)} bank debit for ${event} didn’t go through`,
    debitReturnedBody: (amount: number, day: string, reason: string | null, emailed: 'sent' | 'failed' | 'no-address') =>
      `${money(amount)} was returned by the bank on ${day}${reason ? `: ${reason}` : ''}. Nothing was taken. The spots were released, so the sign-up has ended. ${
        emailed === 'sent' ? 'The family was emailed.'
          : emailed === 'failed' ? 'The email to the family couldn’t be sent, so let them know yourself.'
          : 'The family wasn’t emailed: there’s no address on the sign-up.'}`,
    /** Session B2 (owner rulings 2026-12-12; /marketing, /legal B2 review). A dispute won after it was lost: what the win does not
     *  refund by itself. Item 2: the club took the sign-up off after the loss. Item 3: the loss cancelled a withdrawal's refund. The
     *  door named is the one that reaches both (a refund made in Stripe is booked here by itself, ruling 4A-3). */
    wonTitle: (name: string | null, event: string) => `A dispute over ${name ? `${possessive(name)} payment` : 'a payment'} for ${event} was won`,
    wonTakenOffBody: () =>
      'You won the dispute, so the payment is back in your books. The sign-up was taken off the list after the dispute was lost, so no refund went out. If you still mean to refund it, do it in your Stripe dashboard. We add it to your books here by itself.',
    wonWithdrawnBody: (amount: number) =>
      `You won the dispute, so the payment is back in your books. The ${money(amount)} refund for the people who withdrew didn’t go out when the dispute was lost, and it won’t go by itself. If you still mean to send it, refund ${money(amount)} of the payment in your Stripe dashboard. We add it to your books here by itself.`,
    /** Session B2 (/accounting B2 SHOULD 1; /marketing): won after Stripe made the refund in the loss's moment (voidMade). Nothing
     *  more is refunded; the payer is now paid back once, by that refund, which isn't in the books. */
    wonMadeBody: (amount: number) =>
      `You won the dispute, so the payment is back in your books. A refund of ${money(amount)} went out in Stripe when the dispute was lost, so nothing more is refunded. That refund isn’t in your books: record it as a refund, and if you charge GST/HST, ask your accountant whether a credit note is owed.`,
    /** Session B2 (owner ruling 2026-12-12 item 5; /marketing, /legal B2 review): Stripe made a refund in the moment it stopped being
     *  owed (a lost dispute, or the event put back on, cancelled it here). Nothing books it. */
    voidMadeTitle: (event: string) => `A refund for ${event} went out after it was no longer owed`,
    voidMadeBody: (amount: number, why: 'taken_back' | 'put_back') =>
      (why === 'taken_back'
        ? `A refund of ${money(amount)} went out in Stripe just after it stopped being owed, because the bank or card company had already paid the payer back. It isn’t in your books. Check the payment in your Stripe dashboard. If the payer was paid back twice, ask them to return it. If they keep it, record it as a refund, and if you charge GST/HST, ask your accountant whether a credit note is owed.`
        : `A refund of ${money(amount)} went out in Stripe just after it stopped being owed, because the event was put back on and the sign-up is still on the list. It isn’t in your books: record it as a refund, and if you charge GST/HST, ask your accountant whether a credit note is owed. Check the payment in your Stripe dashboard, then decide whether the sign-up stays.`),
    twiceTitle: (name: string, event: string) => `${possessive(name)} refund for ${event} went through in Stripe after all`,
    twiceBody: (amount: number) =>
      `Stripe finished a refund of ${money(amount)} that you had already marked refunded by hand, so the family may have been refunded twice. Nothing more was added to your books. Check with the family.`,
  },

  /** Your sign-up (the family's page; /legal f, MUST 8; never "Pay now", "receipt" or a last four). */
  mine: {
    /** D8: a bank debit returned; a card payment taken back (/legal SHOULD: "by your card company", the payer's own words). */
    takenBackTitle: (rail: Rail) => (rail === 'bank_debit' ? STATE.returnedByBank : 'Taken back by your card company'),
    takenBack: (amount: number, day: string, club: string, rail: Rail) =>
      `${rail === 'bank_debit' ? `Your bank returned ${money(amount)} on ${day}, after it cleared.` : `Your ${railCompany(rail)} took back ${money(amount)} on ${day}.`} Your sign-up stays as it is while ${club} decides what happens to it. If you have questions, contact ${club}.`,
    refundedTitle: 'Refunded',
    refunded: (amount: number, rail: Rail | null, club: string) =>
      // /legal after-build S3: a by-hand refund is the club's own record of it, never stated as our fact.
      (rail ? `${club} refunded your payment of ${money(amount)} in full, ${backTo(rail)}` : `${club} has recorded that it returned the ${money(amount)} you paid.`),
    onItsWay: (amount: number, rail: Rail) => `${money(amount)} is on its way back to your ${railPlace(rail)}.`,
    /** Stage 1 Session B (O0-1; /legal Session B item 2): the payment is disputed, so the refund waits. Rail, amount and club only. */
    waitsForDispute: (amount: number, rail: Rail, club: string) =>
      `A dispute of this payment is open with your ${railCompany(rail)}, so your refund of ${money(amount)} waits until it is decided. If the decision goes ${possessive(club)} way, the refund goes back to your ${railPlace(rail)}. If it goes your way, you keep the money your ${railCompany(rail)} returned, and no refund follows.`,
    byHand: (amount: number, club: string) => `${club} will return the ${money(amount)} you paid.`,
    clearingSlow: 'This is taking longer than usual. You don’t need to pay again, and your spots are still held. We’ll email you when it clears.',
  },
} as const;

export { methodWord };

// ─── Session 4B: Ask to withdraw, the club's answer, Mark refunded's email (mig 589) ─────────────────────────────────────
// Drawing https://claude.ai/artifact/FtW4FovinYoJmA2sMeBek2 tabs 2, 3, 4 and 6, with /legal 4B's must-fix words where they differ
// (docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md M2, M3, M4, M6, M8, S2, S3) and /accounting 4B's (MUST 4, SHOULD
// 1, 6, 7, 8). No attendee is named in a family email, its subject or heading, or the club's notice (/legal M4): counts there.
// The family's page and the club's windows show first names. Exempt and unregistered: never "credit note" or "HST" (MUST 4).

/** "1 person" / "3 people": how an email and the notice count who a request named. */
export const peopleCount = (n: number) => (n === 1 ? '1 person' : `${n} people`);
/** "Kemi" / "Kemi and Ada" / "3 people": how a button and a window name who a request named (first names, never more than two). */
export const namesOrCount = (names: readonly string[]) =>
  (names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names.length} people`);

export const WITHDRAW_WORDS = {
  /** The family's Your sign-up (tab 2; /legal M2.1, M3, S2; /accounting SHOULD 8). */
  mine: {
    door: 'Ask to withdraw',
    receipt: 'Receipt for event tickets',
    who: 'Who is withdrawing?',
    everyone: 'Everyone',
    policy: 'Refund policy',
    decides: (club: string, names: readonly string[], event: string) =>
      `${club} decides under its refund policy and emails you its answer. ${names.length === 1 ? `${names[0]} stays` : 'They stay'} on the list until then. You can ask until ${event} starts.`,
    /** After a move (/legal M2.1): the fixed line stands in for the policy. */
    moved: (club: string, event: string) =>
      `${club} moved this event, so it refunds what you paid for the people you tick. It emails you when it does. They stay on the list until then. You can ask until ${event} starts.`,
    keep: 'Keep the sign-up',
    go: (names: readonly string[], everyone: boolean) => (everyone ? 'Ask to withdraw everyone' : `Ask to withdraw ${namesOrCount(names)}`),
    askedTitle: (names: readonly string[], everyone: boolean) => (everyone ? 'You asked to withdraw everyone' : `You asked to withdraw ${namesOrCount(names)}`),
    asked: (day: string, club: string) => `Asked on ${day}. ${club} decides under its refund policy and emails you its answer.`,
    askedMoved: (day: string, club: string) => `Asked on ${day}. ${club} moved this event, so it refunds what you paid for the people you asked about. It emails you when it does.`,
    /** /legal S2: a no is not a wall — the line names who to write to. */
    saidNo: (club: string, day: string, contact: string | null) => `${club} couldn’t approve your request on ${day}. Your sign-up stays as it is.${contact ? ` ${questionsOnPage(contact)}` : ''}`,
    withdrawn: 'Withdrawn',
    /** The pill on a person the family asked to withdraw, while the club has not answered (owner 2026-12-04). */
    askedChip: 'Asked to withdraw',
    /** /accounting SHOULD 8: the money card shows each refund and what stands. */
    refunded: REFUND_STANDS_WORDS.refunded,
    refundOnItsWay: (amount: number) => `A refund of ${money(amount)} is on its way.`,
    refundByHand: (amount: number, club: string) => `${club} will return ${money(amount)}.`,
    pick: 'Tick at least one person.',
    say: {
      refused: 'This sign-up can’t ask to withdraw now.',
      open: 'You already asked. The club will email you its answer.',
      started: 'This event has started, so you can’t ask to withdraw now.',
      gone: 'This link no longer works.',
    },
  },

  /** The club's side (tab 3; /accounting SHOULD 6, 7; /legal M4). */
  club: {
    chip: 'Asked to withdraw',
    withdrawnStatus: 'Withdrawn',
    /** The person's own line in the sign-up window's People list, while their request is open (owner 2026-12-04). */
    askedLine: (day: string) => `Asked to withdraw ${day}`,
    /** The request card at the top of the sign-up's window while it waits (owner 2026-12-04). A move that promised a refund (ticked,
     *  or the payment's old "cancels or moves" line) refunds; otherwise the policy decides, with the move as a fact (/legal S4). */
    cardBody: (day: string, promised: boolean, names: readonly string[], everyone: boolean, movedOn: string | null = null) =>
      `${promised ? `Asked on ${day}. You moved this event, so you refund what they paid.` : `Asked on ${day}.${movedOn ? ` You moved this event on ${movedOn}.` : ''} You decide under your refund policy.`}${everyone || !names.length ? '' : ` ${namesOrCount(names)} ${names.length === 1 ? 'stays' : 'stay'} on the list until you answer.`}`,
    answer: 'Answer the request',
    title: (contact: string, names: readonly string[], everyone: boolean) => `${contact} asked to withdraw ${everyone ? 'everyone' : namesOrCount(names)}`,
    askedOn: (day: string) => `Asked on ${day}`,
    askedAfterMove: (day: string) => `Asked on ${day}. You moved this event, so you refund what they paid.`,
    /** After an unticked move (/legal S4): the club answers as for any request, knowing the event moved. */
    askedAfterMovePolicy: (day: string, movedOn: string) => `Asked on ${day}. You moved this event on ${movedOn}.`,
    person: (first: string, child: boolean) => `${first}, ${child ? 'child' : 'adult'}`,
    includesTax: (tax: number, taxName: string) => `Includes ${money(tax)} ${taxName}`,
    /** While the answer window reads its figures from the database. */
    loading: 'Working out the refund…',
    quoteFailed: 'The refund figures didn’t load. Close this and try again.',
    /** The sign-up window's receipt row (ruling 4; /accounting SHOULD 4): every version, each with its credit notes printed in it. */
    receipt: 'Receipt for event tickets',
    receiptVersion: (n: number, day: string) => `Version ${n}, issued ${day}`,
    receiptEmail: 'Email the receipt to the family',
    receiptSent: (email: string) => `Sent to ${email}.`,
    receiptLoading: 'Reading the receipt…',
    receiptFailed: 'The receipt didn’t load. Close this and try again.',
    feeRow: 'Their share of the processing fee',
    refundRow: 'Refund',
    feeTick: (share: number) => `Also refund their share of the processing fee: ${money(share)}`,
    feeHint: (contact: string, feeTotal: number, share: number) =>
      `${contact} paid a ${money(feeTotal)} processing fee. Refunding their share costs you ${money(share)}. Stripe and FieldLogicHQ don’t return that fee to you, so this comes out of your Stripe balance.`,
    policy: 'Refund policy on this sign-up',
    already: (amount: number) => `${money(amount)} already refunded in Stripe on this sign-up.`,
    /** The refund side only: a ticked move, or a payment that read the old "cancels or moves" line. */
    moved: 'You moved this event and chose to refund anyone who asks, or they paid under a refund line that promised it. They get back what they paid.',
    /** The line above the buttons: where the money goes, who comes off, and what the family is sent (by rail and tax class). */
    line: (o: { amount: number; rail: Rail | null; names: readonly string[]; contact: string; taxable: boolean; everyone: boolean; spots: number }) => {
      const where = o.amount <= 0 ? 'No money comes back for them, so no money moves.'
        : o.rail === 'card' ? `${money(o.amount)} goes back to the card they paid with.`
          : o.rail === 'bank_debit' ? `${money(o.amount)} goes back to the bank account they paid from, in about 3 business days.`
            : `${money(o.amount)} goes on your Pending refunds list.`;
      const off = o.everyone ? 'The sign-up comes off the list and its spots open up.'
        : `${namesOrCount(o.names)} ${o.names.length === 1 ? 'comes' : 'come'} off the list and ${o.spots === 1 ? 'the spot opens' : 'the spots open'} up.`;
      // A pending refund sends two emails, never "one" (/accounting SHOULD 6): the answer now, the note when the money leaves. A card
      // refund Stripe has not finished yet does the same, so the card says it too (/legal 4B close).
      const told = !o.taxable || o.amount <= 0 || !o.rail ? `${o.contact} gets one email with your answer.`
        : o.rail === 'bank_debit' ? `${o.contact} gets an email with your answer now, and the credit note when the refund is done.`
          : `${o.contact} gets an email with your answer. The credit note is in it, or in a second email if the refund is still on its way.`;
      return `${where} ${off} ${told}`;
    },
    /** A recorded payment (/accounting SHOULD 5): the credit note and the reissued receipt follow at Mark refunded. */
    byHandNote: (taxable: boolean) => `Press Mark refunded on your Pending refunds list once you have sent it.${taxable ? ' The family gets the credit note then.' : ''}`,
    go: (amount: number, names: readonly string[], everyone: boolean) =>
      (amount > 0 ? `Refund ${money(amount)} and take ${everyone ? 'the sign-up' : namesOrCount(names)} off the list` : `Take ${everyone ? 'the sign-up' : namesOrCount(names)} off the list`),
    sayNo: 'Say no',
    noTitle: (contact: string) => `Say no to ${possessive(contact)} request?`,
    noBody: (names: readonly string[], contact: string) =>
      `${namesOrCount(names)} ${names.length === 1 ? 'stays' : 'stay'} on the list and the payment stays as it is. ${contact} gets one email saying no, with your refund policy.`,
    notYet: 'Not yet',
    close: 'Close',
    /** The people a yes took off, in the sign-up's window (owner 2026-12-02: "Withdrawn {day}, refunded $15.00"). */
    /** The refund's own amount and where it stands (/legal 4B close): "refunded" only once it is, never the person's price. The amount rides only a request that named one person. */
    withdrawnLine: (day: string, refund: { amount: number | null; status: 'waiting' | 'pending' | 'succeeded' | 'by_hand' } | null) => {
      if (!refund) return `Withdrawn ${day}`;
      if (refund.status === 'succeeded') return refund.amount && refund.amount > 0 ? `Withdrawn ${day}, refunded ${money(refund.amount)}` : `Withdrawn ${day}, refunded`;
      if (refund.status === 'by_hand') return `Withdrawn ${day}, refund to send by hand`;
      return `Withdrawn ${day}, refund on its way`;
    },
    said: {
      yes: (amount: number, names: readonly string[], everyone: boolean) =>
        (amount > 0 ? `Refunded ${money(amount)}. ${everyone ? 'The sign-up' : namesOrCount(names)} came off the list.` : `${everyone ? 'The sign-up' : namesOrCount(names)} came off the list.`),
      no: (contact: string) => `Said no to ${possessive(contact)} request.`,
    },
    say: {
      underWay: 'A refund is already on its way for this sign-up. Answer once it’s done.',
      answered: 'This request was already answered.',
      /** /accounting 4B SHOULD A: the press carries the amount the window showed; a different amount now is refused, never sent. */
      figuresChanged: 'The refund figures changed. Close this and open it again.', // (not drawn)
      noMoved: 'You moved this event, so this request can’t be refused.',
      // The family asked while the payment stood; since then it was taken back, or the sign-up came off the list (review 2026-12-02).
      paymentGone: 'This payment was taken back, or this sign-up is off the list, so there is nothing to refund. Say no to close this request.',
    },
  },

  /** The club's notice in Needs attention (/legal M4: no attendee; the contact's name and a count). */
  notice: {
    title: (event: string) => `Asked to withdraw: ${event}`,
    // A sentence, not a dotted line (owner's rule); still no attendee, a count only (/legal 4B M4).
    body: (contact: string, n: number, day: string) => `${contact} asked to withdraw ${peopleCount(n)} on ${day}.`,
  },

  /** The family's emails (tab 6 group 2, with /legal M4, M6; S3). The button is Your sign-up. */
  email: {
    subject: (event: string) => `Your request to withdraw from ${event}`,
    yesHeading: 'Your request was approved',
    everyoneHeading: 'Your sign-up is withdrawn',
    noHeading: 'Your sign-up stays as it is',
    yes: (club: string, event: string, n: number, amount: number, rail: Rail, fee: number, contact: string | null, feeKept = 0) =>
      `${club} has taken ${peopleCount(n)} off your sign-up for ${event} and refunded ${money(amount)}, ${backTo(rail)}${fee > 0 ? ` ${WITHDRAW_FEE(fee)}` : feeKept > 0 ? ` ${WITHDRAW_FEE_KEPT(feeKept)}` : ''} The rest of your sign-up stays as it is. ${questionsLine(contact, club)}`,
    yesDirect: (club: string, event: string, n: number, amount: number, contact: string | null) =>
      `${club} has taken ${peopleCount(n)} off your sign-up for ${event}. You paid ${club} directly, so ${club} will return the ${money(amount)}. To arrange it, ${askLine(contact, club)}. The rest of your sign-up stays as it is.`,
    /** /legal M6: Stripe refused it at the press. */
    yesRefused: (club: string, event: string, n: number, amount: number, rail: Rail, contact: string | null) =>
      `${club} has taken ${peopleCount(n)} off your sign-up for ${event}. ${club} couldn’t send your refund of ${money(amount)} back to your ${railPlace(rail)}, so ${club} will return the money another way. To arrange it, ${askLine(contact, club)}. The rest of your sign-up stays as it is.`,
    yesNothing: (club: string, event: string, n: number, contact: string | null) =>
      `${club} has taken ${peopleCount(n)} off your sign-up for ${event}. No money comes back for ${peopleCount(n)}. The rest of your sign-up stays as it is. ${questionsLine(contact, club)}`,
    everyone: (club: string, event: string, amount: number, rail: Rail, contact: string | null, fee = 0) =>
      `${club} has taken your sign-up for ${event} off the list, as you asked, and refunded ${money(amount)}${fee > 0 ? ', including the processing fee you paid' : ''}, ${backTo(rail)} ${questionsLine(contact, club)}`,
    everyoneDirect: (club: string, event: string, amount: number, contact: string | null) =>
      `${club} has taken your sign-up for ${event} off the list, as you asked. You paid ${club} directly, so ${club} will return the ${money(amount)}. To arrange it, ${askLine(contact, club)}.`,
    everyoneRefused: (club: string, event: string, amount: number, rail: Rail, contact: string | null) =>
      `${club} has taken your sign-up for ${event} off the list, as you asked. ${club} couldn’t send your refund of ${money(amount)} back to your ${railPlace(rail)}, so ${club} will return the money another way. To arrange it, ${askLine(contact, club)}.`,
    everyoneNothing: (club: string, event: string, contact: string | null) =>
      `${club} has taken your sign-up for ${event} off the list, as you asked. No money comes back. ${questionsLine(contact, club)}`,
    no: (club: string, event: string, n: number) =>
      `${club} has looked at your request to withdraw ${peopleCount(n)} from ${event} and can’t approve it. Your sign-up and your payment stay as they are, and you keep the same spots.`,
    policy: (policy: string) => `Its refund policy: ${policy}`,
    button: 'Your sign-up',
    small: 'Anyone with this link can open your sign-up, so keep it to yourself.',
  },

  /** Mark refunded on a taxable sign-up (ruling 5; tab 4 frame 4c; /legal M8). */
  recorded: {
    subject: (club: string, event: string) => `${club} recorded your refund: ${event}`,
    heading: (club: string) => `${club} recorded your refund`,
    body: (club: string, amount: number, day: string, method: 'etransfer' | 'cash' | 'cheque' | 'other', contact: string | null) =>
      `${club} has recorded that it returned ${money(amount)} to you on ${day}, ${method === 'other' ? 'another way' : `by ${methodWord(method).toLowerCase()}`}. If you haven’t received it, ${askLine(contact, club)}.`,
    /** The window's line above its buttons (/legal M8). */
    windowTaxable: (name: string, amount: number, day: string, method: 'etransfer' | 'cash' | 'cheque' | 'other' | null) =>
      `${name} gets an email with your credit note saying you returned ${money(amount)} on ${day}${method ? ` ${method === 'other' ? 'another way' : `by ${methodWord(method).toLowerCase()}`}` : ''}. It can’t be taken back, so press Mark refunded only once you have sent the money.`,
    windowUntaxed: (name: string) => `${name} isn’t emailed.`,
  },
} as const;

/** /legal 4B M4: the fee share a refund carried, said before "The rest". */
/** /legal 4B S3: the fee the family paid that the club left out of this refund. */
function WITHDRAW_FEE_KEPT(fee: number): string { return `The ${money(fee)} processing fee isn’t part of this refund.`; }
function WITHDRAW_FEE(fee: number): string { return `That includes ${money(fee)} of the processing fee you paid.`; }
