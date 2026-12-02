/**
 * MONEY GOING BACK ON A CLUB EVENT — every word a family or a club reads (Board Ready Stage 5 Part 4 Session 4A; drawing
 * https://claude.ai/artifact/WaP46iNY1CMRSPVQMW1S81, rulings 4A-1 to 4A-13). The words are /legal's
 * (docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md items a–m, with its re-check of /marketing's pass) and
 * /accounting's credit note (docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md §3, items 1–7).
 *
 * Rules held here (tests/unit/board-ready-stage5-p4-refund.test.ts):
 *   · a family email never names Stripe and never says "receipt" (/legal MUST 5); "credit note" only in the credit note itself
 *     (ruling 4A-2);
 *   · "back the way you paid" only of a card or a bank refund Stripe accepted; a hand payment is returned by the club (MUST 2);
 *   · a card: "Your card company decides when it shows"; a bank: "It takes about 3 business days, and your bank decides when it
 *     shows";
 *   · "Refund on its way" never "pending" on a screen; the club side may name Stripe; "spots", never "places".
 * Pure: no server imports (the club's windows and the emails both read it).
 */
import { money } from './club-event-price';
import { possessive } from './utils';

export type Rail = 'card' | 'bank_debit';

/** "card" / "bank account": where a refund goes. "card company" / "bank": who took a payment back. */
const railPlace = (rail: Rail) => (rail === 'card' ? 'card' : 'bank account');
const railCompany = (rail: Rail) => (rail === 'card' ? 'card company' : 'bank');
const CLEARING_LINE = 'This bank payment is still clearing. You can refund it once it clears.';

/** The back-the-way-you-paid clause (a refund Stripe accepted). */
const backTo = (rail: Rail) => (rail === 'card'
  ? 'back to the card you paid with. Your card company decides when it shows.'
  : 'back to the bank account you paid from. It takes about 3 business days, and your bank decides when it shows.');
/** {ASK}: write to the club's contact, or reply. */
export const askLine = (contact: string | null) => (contact ? `write to ${contact}` : 'reply to this email');
/** {Q}: the shipped questions line. */
export const questionsLine = (contact: string | null) => (contact ? `Questions? Write to ${contact}.` : 'Questions? Reply to this email.');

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
        `${club} has cancelled ${event} (${when}). You paid ${club} directly, so ${club} will return the ${money(amount)} you paid. To arrange it, ${askLine(contact)}.`,
      /** B'. A card or bank refund Stripe refused at the press (/legal re-check 6). */
      refused: (club: string, event: string, when: string, amount: number, rail: Rail, contact: string | null) =>
        `${club} has cancelled ${event} (${when}). ${club} couldn’t send your refund of ${money(amount)} back to your ${railPlace(rail)}, so ${club} will return the money another way. To arrange it, ${askLine(contact)}.`,
      /** C. Held, unpaid. */
      held: (club: string, event: string, when: string, contact: string | null) =>
        `${club} has cancelled ${event} (${when}). Nothing is owed. If you have already paid ${club}, ${askLine(contact)}.`,
      /** A payment the bank or card company took back before the cancel: nothing for the club to refund (ask 11's words). */
      takenBack: (club: string, event: string, when: string, rail: Rail) =>
        `${club} has cancelled ${event} (${when}). Your ${railCompany(rail)} took back your payment, so there’s nothing for ${club} to refund.`,
    },
    takenOff: {
      refundedSubject: (event: string) => `Refunded and taken off the list: ${event}`,
      subject: (event: string) => `Taken off the list: ${event}`,
      heading: 'Your sign-up was taken off the list',
      refunded: (club: string, event: string, amount: number, rail: Rail) =>
        `${club} has taken your sign-up for ${event} off the list and refunded your payment of ${money(amount)} in full, ${backTo(rail)}`,
      direct: (club: string, event: string, amount: number, contact: string | null) =>
        `${club} has taken your sign-up for ${event} off the list. You paid ${club} directly, so ${club} will return the ${money(amount)} you paid. To arrange it, ${askLine(contact)}.`,
      refused: (club: string, event: string, amount: number, rail: Rail, contact: string | null) =>
        `${club} has taken your sign-up for ${event} off the list. ${club} couldn’t send your refund of ${money(amount)} back to your ${railPlace(rail)}, so ${club} will return the money another way. To arrange it, ${askLine(contact)}.`,
      /** Ruling 4A-11: a sign-up whose payment was taken back, taken off with nothing to refund. */
      takenBack: (club: string, event: string, amount: number, day: string, rail: Rail) =>
        `${club} has taken your sign-up for ${event} off the list. Your ${railCompany(rail)} took back your payment of ${money(amount)} on ${day}, so there’s nothing for ${club} to refund.`,
    },
    backOn: {
      subject: (event: string) => `Back on: ${event}`,
      heading: (event: string) => `${event} is back on`,
      /** A standing paid sign-up (/legal c). Free and held ones keep the shipped back-on body. */
      paid: (club: string, event: string, when: string, contact: string | null) =>
        `${club} has put ${event} back on (${when}). Your sign-up and your payment stay as they are, so no refund is coming. If you can’t come, ${askLine(contact)}.`,
    },
    /** A refund Stripe accepted, then failed (/legal d, MUST 7; /marketing 4 heading). */
    didntReach: {
      subject: (event: string) => `About your refund for ${event}`,
      heading: (rail: Rail) => `Your refund didn’t reach your ${railPlace(rail)}`,
      body: (club: string, event: string, amount: number, rail: Rail, code: string | null, contact: string | null) =>
        `The refund of ${money(amount)} for ${event} didn’t reach your ${railPlace(rail)}${closedClause(code)}. ${club} will return it another way. To arrange it, ${askLine(contact)}.`,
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
      subject: (event: string) => `Your bank took back your payment: ${event}`,
      body: (club: string, event: string, amount: number, day: string, contact: string | null) =>
        `Your bank took back your ${money(amount)} payment to ${club} for ${event} on ${day}. ${club} has been told and decides what happens to your sign-up. Until then, it stays as it is. If you think this was a mistake, or you want to sort it out, ${askLine(contact)}.`,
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
        (feeTax > 0 ? `Processing fee ${money(fee)}, which includes ${money(feeTax)} ${taxName}.` : `Processing fee ${money(fee)}.`),
      appliesTo: (ref: string, event: string, eventDay: string, paidOn: string | null) =>
        `Applies to: reference ${ref}, ${event}, ${eventDay}${paidOn ? `, paid ${paidOn}` : ''}.`,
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
      },
      what: {
        online: 'Refunded the way they paid',
        direct: 'You send it back. Goes on your Refund by hand list.',
        held: 'Ended, nothing to refund',
        clearing: 'Refunded when each clears',
      },
      fees: (n: number, fees: number) =>
        `Stripe’s fee and FieldLogicHQ’s fee on ${n === 1 ? 'this payment' : `these ${n} payments`} aren’t returned to you: ${money(fees)}. If families paid the processing fee, their refund includes it, and you still carry the cost.`,
      balance: (amount: number) =>
        `Refunds come out of your Stripe balance, even after the money has been paid out to your bank account. Make sure it can cover ${money(amount)}, or add funds in Stripe first.`,
      dayPassed: 'This event’s day has passed. Cancelling refunds every payment, even for people who came.',
      emails: (n: number) => `Each of the ${n} sign-ups gets one email that it’s cancelled and what comes back.`,
      keep: 'Keep it',
      go: (amount: number) => (amount > 0 ? `Cancel and refund ${money(amount)}` : 'Cancel the event'),
    },
    /** After the press (/legal l, /marketing 14): each line only when its count is above zero. */
    cancelled: {
      title: (event: string) => `${event} is cancelled`,
      refunded: (n: number, amount: number) => `${n} refunded to cards and bank accounts: ${money(amount)}`,
      couldnt: (n: number, amount: number) => `${n} ${n === 1 ? 'refund' : 'refunds'} couldn’t be made: ${money(amount)}. ${n === 1 ? 'It’s' : 'They’re'} on your Refund by hand list.`,
      onItsWay: (n: number) => `${n} ${n === 1 ? 'refund' : 'refunds'} on ${n === 1 ? 'its' : 'their'} way. Stripe hasn’t finished ${n === 1 ? 'it' : 'them'}. We’ll tell you if one fails.`,
      direct: (n: number, amount: number) => `${n} paid you directly: ${money(amount)}. On your Refund by hand list.`,
      clearing: (n: number, amount: number) => `${n} bank ${n === 1 ? 'payment is' : 'payments are'} still clearing: ${money(amount)}. Each is refunded when it clears.`,
      held: (n: number) => `${n} held ${n === 1 ? 'sign-up' : 'sign-ups'} ended.`,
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
        `They paid you ${money(amount)} directly, ${method === 'other' ? 'another way' : `by ${methodWord(method).toLowerCase()}`}. This sign-up comes off the list now, and they get one email saying ${club} will return the money. The ${money(amount)} goes on your Refund by hand list. Press Mark refunded there once you have sent it.`,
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
    },
    /** Refund by hand (ruling 4A-10), the Mark refunded window (ruling 9), and the rows' lines (/legal re-check 8). */
    byHand: {
      title: 'Refund by hand',
      count: (n: number, amount: number) => `${n} to do, ${money(amount)}`,
      head: { who: 'Sign-up', paid: 'Paid', how: 'How', why: 'Why' },
      whyDirect: 'Paid you directly',
      whyFailed: (code: string | null) => refundFailureWords(code),
      onItsWay: (rail: Rail) => (rail === 'bank_debit'
        ? 'Refund on its way. A bank refund takes about 3 business days. Stripe hasn’t finished it. Check your Stripe dashboard before you send the money another way.'
        : 'Refund on its way. Stripe hasn’t finished it. Check your Stripe dashboard before you send the money another way.'),
      mark: 'Mark refunded',
      markDone: 'Marked refunded.',
      markTitle: (name: string, amount: number) => `Mark ${possessive(name)} ${money(amount)} refunded`,
      day: 'Date refunded',
      how: 'How',
      amountHint: 'The whole amount for this sign-up.',
      marked: (by: string, on: string, method: 'etransfer' | 'cash' | 'cheque' | 'other') => `Marked refunded by ${by} on ${on}, ${methodWord(method).toLowerCase()}.`,
      close: 'Close',
    },
    pills: { refunded: 'Refunded', onItsWay: 'Refund on its way', byHand: 'Refund by hand', takenBack: 'Taken back', clearing: 'Refund when it clears' },
    takenBack: {
      line: 'The bank or card company took this payment back. It’s reversed in your books.',
      receivedAgain: (by: string, on: string) => `Paid again: marked received by ${by} on ${on}.`,
      takeOff: 'Take off the list',
    },
    say: {
      nothing: 'This sign-up has nothing to refund.',
      clearing: CLEARING_LINE,
      gone: 'This sign-up is no longer on the list.',
      notByHand: 'This refund isn’t on your Refund by hand list any more.',
      inStripe: 'Stripe already has a refund of this payment. Check it in your Stripe dashboard first.',
      refused: 'Check the date and how it was sent.',
      already: 'This event is already cancelled.',
      notCancelled: 'This event isn’t cancelled.',
      begun: 'A refund of this payment has begun, so it can’t be undone.',
    },
  },

  /** The owners' notices (/legal d, f, g, h, j; /marketing 9; never an attendee, never a card's last four). */
  notice: {
    failedTitle: (name: string, event: string, rail: Rail) => `${possessive(name)} refund for ${event} didn’t reach the ${railPlace(rail)}`,
    failedBody: (amount: number, refused: boolean) =>
      `${money(amount)} ${refused ? 'couldn’t be sent' : 'came back'}. This sign-up is on your Refund by hand list. Send the money another way, then press Mark refunded.`,
    slowTitle: (name: string, event: string) => `${possessive(name)} refund for ${event} isn’t finished yet`,
    slowBody: (amount: number) =>
      `Stripe hasn’t finished refunding ${money(amount)}. Refunds come out of your Stripe balance; if it’s low, add funds in Stripe. Don’t send the money another way while Stripe is still refunding it.`,
    lateSlowTitle: (event: string) => `A late payment for ${event} still isn’t refunded`,
    lateSlowBody: (amount: number, spots: number, day: string) =>
      `A payment of ${money(amount)} for ${spots} ${spots === 1 ? 'spot' : 'spots'} arrived after the spots were released. We started refunding it on ${day} and Stripe still hasn’t finished it. Open the payment in your Stripe dashboard. If its refund is pending, wait. If it failed or isn’t there, refund the payment in full yourself. No sign-up was made.`,
    takenBackTitle: (name: string, event: string) => `${possessive(name)} bank payment for ${event} was taken back after it cleared`,
    takenBackBody: (amount: number, day: string) =>
      `The bank took back ${money(amount)} on ${day}. The payment is reversed in your books. The sign-up stays on the list, no longer marked paid. Press Take off the list, or leave it and press Mark received if the family pays you another way. The processing fee on it isn’t returned, and Stripe may charge a fee of its own.`,
    lostTitle: (event: string) => `A dispute over a payment for ${event} was lost`,
    disputeLostBody: (amount: string, day: string, name: string | null, ref: string) =>
      `The bank took back ${amount} on ${day} (reference ${ref}). The payment is reversed in your books. ${name ? `${possessive(name)} sign-up` : 'The sign-up'} is still on the list and is no longer marked paid. Take it off the list, or leave it and press Mark received if the family pays you another way. Don’t refund this payment: the bank has already taken the money back. The processing fee isn’t returned, and Stripe’s dispute fee comes out of your Stripe balance.`,
    fromStripeTitle: (event: string) => `A refund made in Stripe was added to ${event}`,
    fromStripeBody: (amount: number, name: string, day: string, note: boolean, ended: boolean) =>
      `${money(amount)} was refunded in Stripe on ${possessive(name)} payment on ${day}. We added it to your books under Club events${note ? ', with a credit note' : ''}. ${ended ? 'The sign-up ended and its spots went back.' : 'The sign-up stays on the list.'} The family was emailed.`,
    fromStripeUnbookedTitle: 'A refund made in Stripe wasn’t added to your books',
    /** Why a refund made in Stripe wasn't booked (/legal after-build N4: "no record of" only when there is none). */
    fromStripeUnbooked: (amount: number, why: string) => `${money(amount)} was refunded in Stripe ${
      why === 'taken_back' ? 'on a payment the bank or card company had already taken back'
        : why === 'already_refunding' ? 'on a payment you’re already refunding here. Check in Stripe that the family isn’t refunded twice'
          : why === 'more_than_paid' ? 'for more than is left of the payment'
            : 'on a payment we have no record of'}. Nothing was changed in your books.`,
    twiceTitle: (name: string, event: string) => `${possessive(name)} refund for ${event} went through in Stripe after all`,
    twiceBody: (amount: number) =>
      `Stripe finished a refund of ${money(amount)} that you had already marked refunded by hand, so the family may have been refunded twice. Nothing more was added to your books. Check with the family.`,
  },

  /** Your sign-up (the family's page; /legal f, MUST 8; never "Pay now", "receipt" or a last four). */
  mine: {
    takenBackTitle: 'Payment taken back',
    takenBack: (amount: number, day: string, club: string, rail: Rail) =>
      `Your ${railCompany(rail)} took back ${money(amount)} on ${day}. Your sign-up stays as it is while ${club} decides what happens to it. If you have questions, contact ${club}.`,
    refundedTitle: 'Refunded',
    refunded: (amount: number, rail: Rail | null, club: string) =>
      // /legal after-build S3: a by-hand refund is the club's own record of it, never stated as our fact.
      (rail ? `${club} refunded your payment of ${money(amount)} in full, ${backTo(rail)}` : `${club} has recorded that it returned the ${money(amount)} you paid.`),
    onItsWay: (amount: number, rail: Rail) => `${money(amount)} is on its way back to your ${railPlace(rail)}.`,
    byHand: (amount: number, club: string) => `${club} will return the ${money(amount)} you paid.`,
    clearingSlow: 'This is taking longer than usual. You don’t need to pay again, and your spots are still held. We’ll email you when it clears.',
  },
} as const;

export { methodWord };
