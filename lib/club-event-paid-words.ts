/**
 * PAID CLUB EVENTS — every word, club side and family side (Board Ready Stage 5 Part 4, Session 2). Drawing
 * BOARD_READY_STAGE5_P4_DRAWINGS.html tabs 1–5, 8 and 9 (drawn 2026-11-30, ruled "all as recommended"); the reviews
 * docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md and the paid-events /legal review for the email words.
 * Where the drawing and a ruling differ, the ruling's words are here: the fixed refund line is ruling 9's ("cancels or moves"),
 * the non-owner policy line ruling 4's, the keep line /legal's 1c. "Spots", never "places". `// (not drawn)` marks words
 * /marketing still passes. No imports beyond the price module, so every surface reads one copy.
 */
import { money } from './club-event-price';
import { possessive } from './utils';
import { PAY_STATE_WORDS as STATE } from './pay-state-words';

const count = (n: number) => n.toLocaleString('en-CA');
const people = (n: number) => `${count(n)} ${n === 1 ? 'person' : 'people'}`;
const spots = (n: number) => `${count(n)} ${n === 1 ? 'spot' : 'spots'}`;

/** How a club marks money it was paid directly (the Mark received window's picker). */
export type PayMethod = 'etransfer' | 'cash' | 'cheque' | 'other';
export const PAY_METHODS = ['etransfer', 'cash', 'cheque', 'other'] as const satisfies readonly PayMethod[];
/** How a sign-up was paid: by the club's mark, or online at the press (Session 3, mig 581). */
export type PaidHow = PayMethod | 'card' | 'bank_debit';

/** How a payment arrived, as one word. Also read inside a sentence ("Paid online by card at sign-up"), so it stays bare. */
const PAID_HOW: Record<PaidHow, string> = { etransfer: 'E-transfer', cash: 'Cash', cheque: 'Cheque', other: 'Other', card: 'Card', bank_debit: 'Bank debit' };
export type PayRail = 'card' | 'bank_debit';

/**
 * The ruled fixed line under every refund policy a family or a team reads (ruling 9, amending 23), as amended by "A move is the
 * club's choice" (RULED 2026-12-14): a cancel refunds what was paid; a move falls under the club's policy (/legal S1's sentence).
 * Stored per payment and per team bill (`refund_fixed_line`) exactly as read, both sentences together.
 */
export const fixedRefundLine = (club: string) =>
  `If ${club} cancels this event, it refunds what you paid. If ${club} moves it, ${club} decides under the refund policy above.`;
/** The line every payment and team bill read before 2026-12-14's ruling. A stored line that is empty is shown as this one. */
export const oldFixedRefundLine = (club: string) => `If ${club} cancels or moves this event, it refunds what you paid.`;
/** What a payment or team bill keeps: its stored line, or the old one when it stored none (never today's line). */
export const keptFixedRefundLine = (stored: string | null | undefined, club: string) => stored?.trim() ? stored : oldFixedRefundLine(club);
/** The stored line promised a refund on a move (the old "cancels or moves" line, or none stored): mig 648's
 *  club_event_line_promises_move, word for word. */
/** After a move: the club refunds (a promised sign-up) or decides under its policy (/legal M3). The move email and the paid-while-
 *  moving copy both say it, so it lives once. */
export const promisedOrPolicy = (club: string, promised: boolean): string =>
  promised ? `${club} will refund what you paid.` : `${club} decides under its refund policy and emails you its answer.`;
export const linePromisesMoveRefund = (stored: string | null | undefined) => !stored?.trim() || stored.includes('cancels or moves');

export const PAID_WORDS = {
  /** The event window's Sign-up section (drawing tab 2). */
  window: {
    /** The tick's hint once paid events are open: "Free." leaves it (ruling 5). */
    signupTickHint: 'Families sign up with no account and get a link to their sign-up.',
    price: 'Price',
    kinds: { free: 'Free', one: 'One price', adult_child: 'Adult and Child' },
    each: 'Each person', // (not drawn) One price's box
    adult: 'Adult',
    child: 'Child',
    priceHint: 'What a family pays, tax included. A child can be $0.00.',
    priceHintOne: 'What each person pays, tax included.', // (not drawn)
    tax: 'GST/HST',
    taxable: 'Taxable',
    exempt: 'Exempt',
    taxableHint: (name: string, adult: number, child: number | null) =>
      (child == null ? `Includes ${money(adult)} ${name} on each person` : `Includes ${money(adult)} ${name} on an adult, ${money(child)} on a child`),
    exemptHint: (name: string) => `No ${name}`,
    taxNote: 'Dinners and event tickets are usually charged tax, even by a non-profit club. Choose Exempt only if your accountant says this one is not.',
    holdFor: 'Hold spots for',
    days: (n: number) => (n === 1 ? 'day' : 'days'),
    // /legal 2026-11-30 SHOULD 7 (amends the drawn line, which read two ways): the hold never runs past Sign up by.
    holdHint: 'How long a family has to pay you. Spots go back if you haven’t marked them paid by then. A hold never runs past Sign up by.',
    // Mig 644 (owner 2026-12-14): the club that logs payments late can keep a hold from ever running out.
    holdSafety: 'If a hold runs out before you’ve marked a payment received, Mark received puts the family back on the list, as long as there is still room.',
    holdManual: 'I’ll release spots myself',
    holdManualHint: 'Spots stay held until you mark them paid or take the family off the list. Nothing is released automatically, even after Sign up by. Families are told you’ll confirm their payment.',
    howToPay: 'How families pay',
    howToPayPlaceholder: 'E-transfer to treasurer@yourclub.ca. Put your reference in the message.', // (not drawn) the drawing's example, made the club's own
    howToPayHint: 'Families read this after they sign up.',
    // Session 3 (mig 628): a team pays the club by hand, whatever the club's own way of taking cards. (not drawn) /marketing
    howTeamsPay: 'How teams pay',
    howTeamsPayHint: 'Teams read this on their bill.',
    howFamiliesAndTeamsPay: 'How families and teams pay',
    howFamiliesAndTeamsPayHint: 'Families read this after they sign up. Teams read it on their bill.',
    // Part 5 part 2a (drawing S3P2 tab 4; asks 72, 73): the day a team's bill is due, under Sign up by.
    teamsPayBy: 'Teams pay by',
    teamsPayByBlank: 'Same as Sign up by',
    teamsPayByBlankEvent: 'The event’s day',
    teamsPayByHint: 'The day a team’s bill is due. Never after sign-ups close. A bill already sent keeps the day it was sent with.',
    policy: 'Refund policy',
    /** Under the words (refund wording per source, 2026-11-30, drawing tab 4): which words these are. */
    policyHint: 'Your club policy. It covers every paid event.',
    ownPolicyHint: 'Your club’s words for club events. They cover every paid event.',
    /** Club seats Stage 2: the refund policy's home, by name (lib/money-setup.ts). */
    changeIn: (path: string) => `Change in ${path}`,
    familiesAlsoRead: (club: string) => `Families also read: “${fixedRefundLine(club)}”`,
    /** No policy yet: the owner writes it here (ruling 23); anyone else reads ruling 4's line. */
    ownerWritesAbove: 'Write your club policy.',
    ownerWritesUnder: (path: string) => `Paid events use it unless you write different words for club events in ${path}. Anything else without its own words uses it too.`,
    noPolicyOther: 'Your club has no refund policy yet. The club owner writes it, then this event’s sign-ups can open.',
    savePolicy: 'Save the policy', // (not drawn)
    /** The foot beside Add event: the prices (drawing tab 2). */
    footPrices: (p: { adult: number; child: number } | null, one: boolean) =>
      (!p ? '' : one ? `${money(p.adult)} each` : `Adult ${money(p.adult)}, Child ${money(p.child)}`),
    priceChanged: (n: number) => `${count(n)} ${n === 1 ? 'sign-up keeps the price and tax it' : 'sign-ups keep the price and tax they'} signed up with. The new price is for new sign-ups.`,
    /** What a priced event still needs before families can sign up (not drawn: "the window's foot says what's missing"). */
    notReady: {
      lead: 'Paid sign-ups open once', // (not drawn)
      policy: 'the club owner writes the refund policy', // (not drawn)
      howToPay: 'you fill in How families pay', // (not drawn)
      howTeamsPay: 'you fill in How teams pay', // (not drawn)
      howFamiliesAndTeamsPay: 'you fill in How families and teams pay', // (not drawn)
      tax: 'your club’s billing address has a province (it sets the GST/HST rate)', // (not drawn)
      address: 'your public site has a mailing address (the family’s copy names the seller’s address)', // (not drawn) /legal SHOULD 3
    },
  },
  check: {
    price: 'Enter a price from $0.00 to $10,000.00.', // (not drawn)
    holdDays: 'Enter a number of days from 1 to 60.', // (not drawn)
    howToPayLong: 'Keep this to 300 characters.', // (not drawn)
    teamsPayByAfter: (day: string) => `Teams pay by can’t be after Sign up by (${day}).`,
    teamsPayByAfterEvent: 'Teams pay by can’t be after the event’s first day.', // (not drawn) no Sign up by
    paidToFree: (n: number) => `${people(n)} signed up at a price, so this event can’t go back to Free.`,
    policyBlank: 'Write the refund policy first.', // (not drawn)
  },
  /** Doors that refuse once money has moved (ruling 8; the Session 2 guard until Session 4 builds refunds). */
  refuse: {
    delete: 'Money has moved on this event. Cancel it instead.',
    cancel: 'Someone has paid for this event, so it can’t be cancelled yet.', // (not drawn) lifted in Session 4
    takeOff: 'This sign-up is marked paid, so it can’t be taken off the list yet.', // (not drawn) lifted in Session 4
  },
  /** The event page's box and the form (drawing tab 3). */
  box: {
    prices: (p: { adult: number; child: number }, one: boolean) => (one ? `${money(p.adult)} a person` : `Adult ${money(p.adult)}, Child ${money(p.child)}`), // one: (not drawn)
    taxIncluded: 'Tax included.',
    soldOut: 'Sold out',
  },
  form: {
    adultPrice: (cents: number) => `Adult ${money(cents)}`,
    childPrice: (cents: number) => `Child ${money(cents)}`,
    keepLine: (club: string) => `${club} keeps your name, your email address and a record of this payment. The names and answers of the people coming are deleted 90 days after the event.`,
    check: 'Check your sign-up',
  },
  checkStep: {
    back: 'Change something',
    title: 'Check your sign-up',
    adult: 'Adult',
    child: 'Child',
    total: 'Total',
    includesTax: (cents: number, name: string) => `Includes ${money(cents)} ${name}`,
    contact: 'Your contact',
    // day null = the club releases spots by hand (mig 644): no date is ever shown.
    heldUntil: (n: number, day: string | null) => `Your ${spots(n)} ${n === 1 ? 'is' : 'are'} held until ${day ?? 'the club confirms your payment'}`,
    payBy: (club: string, day: string | null = '') => (day === null
      ? `Pay ${club} as soon as you can. You’ll see how on the next page and in your email.`
      : `Pay ${club} by then. You’ll see how on the next page and in your email.`),
    policy: 'Refund policy',
    hold: 'Hold my spots',
    holding: 'Holding your spots…', // (not drawn)
    freeGo: 'Sign up',
    seller: (club: string) => `Sold by ${club}. FieldLogicHQ provides this page and is not part of the sale.`,
    priceChanged: 'This event’s price or tax changed while you were signing up. Check the new total.', // (not drawn)
    /** Part 4 Session 5: the club moved the event while this page was open; nothing was held or charged. (/legal and /marketing to read.) */
    eventMoved: (when: string, where: string) => `The club moved this event to ${when}${where ? `, ${where}` : ''} while you were signing up. Nothing has been held or charged. Check the details, then go on if the new details work for you.`, // (not drawn; /legal 2026-12-03: "details", since a move can be the place alone)
  },
  /** After "Hold my spots" (drawing tab 3's last screen). */
  held: {
    title: 'Your spots are held',
    summary: (n: number, day: string | null, total: number) => (day === null ? `${spots(n)}, held. To pay: ${money(total)}.` : `${spots(n)}, held until ${day}. To pay: ${money(total)}.`),
    howTitle: (club: string) => `How to pay ${club}`,
    ifNot: (club: string, day: string | null, email: string) => (day === null
      ? `Your spots stay held until ${club} marks your payment received. We sent all of this to ${email}.`
      : `If ${club} hasn’t marked it paid by ${day}, your spots go back. We sent all of this to ${email}.`),
    ifNotNoEmail: (club: string, day: string | null) => (day === null
      ? `Your spots stay held until ${club} marks your payment received. Open your sign-up now and bookmark it.`
      : `If ${club} hasn’t marked it paid by ${day}, your spots go back. Open your sign-up now and bookmark it.`), // (not drawn)
  },
  /** "Spots held: {event}" — the family's copy, standing alone (ruling 27, /legal 1; drawing tab 9). */
  heldEmail: {
    subject: (event: string) => `Spots held: ${event}`,
    keep: 'This is your copy of your sign-up. Keep it.',
    line: (n: number, kind: 'adult' | 'child' | 'person', unit: number) =>
      `${count(n)} ${kind === 'adult' ? (n === 1 ? 'adult' : 'adults') : kind === 'child' ? (n === 1 ? 'child' : 'children') : (n === 1 ? 'person' : 'people')} at ${money(unit)}: ${money(n * unit)}`,
    total: (total: number, tax: number, name: string | null) => (tax > 0 && name ? `Total ${money(total)}, which includes ${money(tax)} ${name}.` : `Total ${money(total)}.`),
    heldUntil: (n: number, day: string | null) => `Your ${spots(n)} ${n === 1 ? 'is' : 'are'} held until ${day ?? 'the club confirms your payment'}.`,
    howToPay: (how: string) => `How to pay: ${how}`,
    policy: 'Refund policy:',
    foot: (ref: string, club: string, address: string | null) =>
      `Reference ${ref}. Sold by ${club}${address ? `, ${address}` : ''}. FieldLogicHQ provides this service and is not part of the sale.`,
    gstNumber: (number: string) => `GST/HST number ${number}.`, // (not drawn) /accounting: a registered seller's number on the family's copy
  },
  /** "Spots released: {event}" (ruling 7; /legal's words: no Sign up again, the only link is Your sign-up). */
  releasedEmail: {
    subject: (event: string) => `Spots released: ${event}`,
    body: (event: string, day: string, club: string, byDay: string, contact: string | null) =>
      `Your spots for ${event} on ${day} were released because ${club} did not receive your payment by ${byDay}. If you have already paid, ${contact ? `write to ${contact}` : `contact ${club}`}.`,
    because: 'you held spots for this event',
  },
  /** The cancel notice to a sign-up with spots held, unpaid (/legal 2026-11-30 MUST-FIX 1: never "nothing you need to do"). */
  cancelHeld: (club: string, event: string, when: string) => `${club} has cancelled ${event} (${when}). Nothing is owed. If you have already paid, contact ${club}.`,
  /** Your sign-up (drawing tab 5). */
  mine: {
    heldUntil: (day: string | null, owed: number) => `Held until ${day ?? 'the club confirms your payment'}. To pay: ${money(owed)}`,
    paid: 'Paid',
    paidOn: (total: number, day: string) => `${money(total)}, received by the club on ${day}.`, // (not drawn) a club-recorded payment
    released: (club: string, day: string) => `Your spots went back on ${day} because ${club} hadn’t marked your payment received. Nothing is owed. If you’ve already paid, contact ${club}.`, // (not drawn)
    releasedTitle: 'Spots released', // (not drawn)
    holdEnded: 'Your spots went back, so this sign-up can’t change.', // (not drawn)
    paidPeopleFixed: 'Your sign-up is paid, so you can change answers but not who’s coming.', // (not drawn)
    paidCantEnd: 'Your sign-up is paid. To come off the list, contact the club.', // (not drawn) Ask to withdraw arrives in Session 4
  },
  /** Who's coming and a sign-up's window (drawing tab 4). */
  whosComing: {
    paid: 'Paid',
    held: 'Held, unpaid',
    cols: { amount: 'Amount', payment: 'Payment', how: 'How' },
    heldUntilPill: (shortDay: string | null) => (shortDay === null ? 'Held' : `Held until ${shortDay}`),
    paidPill: 'Paid',
    releasedPill: 'Released', // (not drawn)
    how: PAID_HOW,
    /** D11 (Stage 2): the How column and export say an online payment as the tournament and house league records do. Never read
     *  into a sentence: the window's "Paid online by …" line keeps `how`. */
    howCell: { ...PAID_HOW, card: STATE.onlineCard, bank_debit: STATE.onlineBankDebit } as Record<PaidHow, string>,
    clearingPill: 'Clearing', // (not drawn) a bank debit, up to 5 business days
    /** Owner ruling 2026-12-04 (replaces the 12-01 "paying now" line): a family on the card or bank page is a row in Coming. */
    payingPill: 'Paying',
    noHow: '—',
    phonePaying: (n: number) => `${people(n)}, paying now`,
    phoneHeld: (n: number, shortDay: string | null) => (shortDay === null ? `${people(n)}, held` : `${people(n)}, held until ${shortDay}`),
    phonePaid: (n: number) => `${people(n)}, paid`,
    phoneClearing: (n: number) => `${people(n)}, bank debit clearing`, // (not drawn)
    window: {
      amount: 'Amount',
      includesTax: (cents: number, name: string) => `Includes ${money(cents)} ${name}`,
      payment: 'Payment',
      heldUntil: (day: string | null) => (day === null ? 'Held until you mark it received' : `Held until ${day}`),
      paysDirect: 'Pays the club directly',
      releasedOn: (day: string) => `Released on ${day}, unpaid`, // (not drawn)
      paidOn: (day: string, how: string) => `Paid ${day} (${how.toLowerCase()})`, // (not drawn)
      paysOnline: (how: string) => `Paid online by ${how.toLowerCase()} at sign-up`, // (not drawn)
      clearingSince: (day: string) => `Bank debit clearing since ${day}`, // (not drawn)
      markReceived: 'Mark received',
      undo: 'Undo Mark received', // (not drawn)
      marked: (who: string, day: string) => `Marked received by ${who} on ${day}`, // (not drawn)
      undone: (who: string, day: string) => `Undone by ${who} on ${day}`, // (not drawn)
    },
  },
  /**
   * PAID AT THE PRESS, by card or bank debit (Session 3; Session 1 ruling 3; owner rulings 2026-12-01). Every family-facing line
   * is /legal's final wording (docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md, "Final words"). Card brand and
   * last four appear in the family's copy email ONLY (/legal SHOULD 3): never on the link page, the club's window or an export.
   */
  online: {
    /** The event window, a club whose payouts are connected (drawing tab 2, D:496). */
    window: {
      how: 'By card or bank debit when they sign up.',
      howCardOnly: 'By card when they sign up.', // (not drawn) a club whose bank debit isn't on
      feeFamily: 'Families pay the processing fee. That’s your Online payments setting.',
      feeClub: 'Your club pays the processing fee. That’s your Online payments setting.', // (not drawn)
      termsOwner: 'you agree to the Payments Terms for event tickets on the Online payments card',
      termsOther: 'the club owner agrees to the Payments Terms for event tickets on the Online payments card',
      paused: 'your Online payments card takes payments again', // (not drawn) Stripe paused the account's card payments
      /** Stage 3 Session B (U2, drawing tab 2 A and B; /marketing 2026-12-12). A: the owner, payouts not connected. B: connected. */
      setUpHint: 'Families can pay by card or bank debit when they sign up, instead of holding their spots, once your club turns on online payments.',
      setUpLink: 'Turn on online payments',
      noHold: 'While online payments are on, families can’t use Hold my spots and pay you later.',
    },
    /** The check step's buttons (/legal 5; ruling 3: each its own total). */
    check: {
      pay: (charge: number, rail: 'card' | 'bank_debit') => `Sign up and pay ${money(charge)} by ${rail === 'card' ? 'card' : 'bank debit'}`,
      paying: 'Opening the payment page…', // (not drawn)
      includesFee: (fee: number) => `Includes a ${money(fee)} processing fee.`,
      held30: 'Your spots are held for 30 minutes while you pay.',
      bankHow: 'You approve the debit by signing in to your bank. It clears in up to 5 business days, and your spots are held while it does. We’ll email you when it clears.',
      changed: (club: string) => `${club} changed its refund policy. Read it, then press Sign up and pay again.`,
      cad: 'All amounts are in Canadian dollars.',
      couldntOpen: 'The payment page didn’t open. Nothing was charged. Try again in a minute.', // (not drawn)
    },
    /** Back from Stripe's page (/legal 5). */
    back: {
      paidTitle: 'You’re signed up',
      paid: (charge: number, email: string) => `Your payment of ${money(charge)} went through. We sent your copy to ${email}.`,
      confirming: (email: string) => `We’re confirming your payment. Your spots are held, and we’ll email your copy to ${email} as soon as it’s done.`,
      noEmail: 'We couldn’t email your copy. Open your sign-up now and bookmark it.',
      /** The same lines without "We sent your copy", for when it didn't go (/legal after-build MUST 2: replace, never append). */
      paidNoCopy: (charge: number) => `Your payment of ${money(charge)} went through.`,
      bankNoCopy: 'Your bank debit has started. Your spots are held while it clears, up to 5 business days.',
      /** A late payment whose refund Stripe hasn't accepted yet: ours, still being made, so "We are refunding", never "refunded"
       *  and never the club's (/legal Session 3 MUST-FIX 1; Session 4A review i). `club` is set when the event was cancelled. */
      lateNotYet: (event: string, charge: number, cancelledBy: string | null) =>
        `${cancelledBy ? `${cancelledBy} has cancelled ${event}, so no sign-up was made.` : `We could not hold your spots for ${event}, so no sign-up was made.`} We are refunding your payment of ${money(charge)} in full.`,
      /** Its refund failed (Stripe refused it, or it failed later): only now is it the club's to return (/legal MUST 5). */
      lateFailed: (event: string, club: string, cancelled: boolean) =>
        `${cancelled ? `${club} has cancelled ${event}, so no sign-up was made.` : `We could not hold your spots for ${event}, so no sign-up was made.`} ${club} will refund your payment in full. Questions? Contact ${club}.`,
      /** The refund was accepted, and the event had been cancelled (Session 4A review i). */
      lateCancelled: (club: string, event: string, charge: number, rail: 'card' | 'bank_debit') =>
        `${club} has cancelled ${event}, so no sign-up was made. We have refunded your payment of ${money(charge)} in full. ${rail === 'card' ? 'Your card company decides when it shows.' : 'It takes about 3 business days, and your bank decides when it shows.'}`,
      bankTitle: 'You’re signed up. Your payment is clearing.', // (not drawn) the bank copy's heading
      bank: (email: string) => `Your bank debit has started. Your spots are held while it clears, up to 5 business days. We sent your copy to ${email} and will email you when it clears.`,
      leftTitle: 'Nothing was charged', // (not drawn)
      left: 'You left before paying, so nothing was charged and no sign-up was made. Your spots are free again. We delete what you typed within a day.',
      backToEvent: 'Back to the event', // (not drawn)
    },
    /** Your sign-up (/legal 5). Never a card's last four here (a bearer link). */
    mine: {
      paid: (charge: number, rail: 'card' | 'bank_debit', day: string) => `Paid. ${money(charge)} by ${rail === 'card' ? 'card' : 'bank debit'} on ${day}.`,
      clearing: (charge: number, day: string) => `${money(charge)} by bank debit, started ${day}. Banks take up to 5 business days. We’ll email you when it clears.`,
      clearingHeld: 'Your spots are held.',
      failed: (club: string, day: string) => `Your bank payment didn’t go through, so your spots went back on ${day}. Nothing is owed. If you have questions, contact ${club}.`,
    },
    /** The family's copy, paid (ruling 27, /legal must-have 1; /legal 1). */
    paidEmail: {
      subject: (event: string) => `Signed up and paid: ${event}`,
      heading: 'You’re signed up',
      fee: (fee: number) => `Processing fee: ${money(fee)}`,
      total: (charge: number, tax: number, name: string | null) => (tax > 0 && name ? `Total ${money(charge)}, which includes ${money(tax)} ${name}.` : `Total ${money(charge)}.`),
      paidBy: (day: string, card: string) => `Paid on ${day} by ${card}.`,
      /** A debit that settled before its "completed" arrived gets the paid copy: by bank debit, never "by card" (/legal MUST 3). */
      paidByBank: (day: string, last4: string | null) => `Paid on ${day} by bank debit${last4 ? ` from the account ending ${last4}` : ''}.`,
      signedUpBy: (name: string) => `Signed up by ${name}.`,
      linkNote: 'This email is your copy. The Your sign-up link stops working 30 days after the event.',
      because: 'you signed up for this event',
      /** Part 4 Session 5, gap 3 (owner 2026-12-03; /legal + /accounting): only for a family that was on Stripe's page when the club
       *  moved the event, so the move email never reached it. Mirrors the move email's paid and clearing wordings (/legal 4B M1, M3). */
      moved: (club: string, event: string, before: string, now: string, clearing: boolean, promised: boolean) =>
        `Before you paid, ${club} moved ${event}. It was ${before}. It is now ${now}. If that doesn’t work for you, open Your sign-up${clearing ? ' once your payment clears' : ''} and choose Ask to withdraw. ${promisedOrPolicy(club, promised)} You can ask until ${event} starts.`,
    },
    /** The bank copy at the press, and the one line when it clears (owner ruling 2026-12-01 ask 2; /legal 2). */
    bankEmail: {
      subject: (event: string) => `Signed up, payment clearing: ${event}`,
      heading: 'You’re signed up. Your payment is clearing.',
      payLine: (charge: number, last4: string | null, day: string) =>
        `Payment: ${money(charge)} by bank debit${last4 ? ` from the account ending ${last4}` : ''}, started ${day}. Banks take up to 5 business days to clear it. Your spots are held while it clears. We’ll email you when it clears. If it doesn’t go through, your spots go back and we’ll tell you.`,
      clearedSubject: (event: string) => `Payment cleared: ${event}`,
      cleared: (charge: number, club: string, event: string, day: string) =>
        `Your ${money(charge)} bank payment to ${club} for ${event} cleared on ${day}. Your sign-up is paid. Keep the email we sent when you signed up as your copy.`,
    },
    /** A bank debit that didn't go through (/legal 3). Never "Pay now", "receipt" or "owes again" (/legal MUST 1). */
    failedEmail: {
      subject: (event: string) => `Your bank payment didn’t go through: ${event}`,
      body: (charge: number, event: string, day: string, reason: string | null, club: string) =>
        `Your bank returned your ${money(charge)} payment for ${event} on ${day}${reason ? `: ${reason}` : ''}. Nothing was taken from your account, and nothing is owed to ${club} for it. Your spots were released, so this sign-up has ended.`,
      questions: (contact: string | null, club: string) => (contact ? `Questions? Write to ${contact}.` : `Questions? Contact ${club}.`),
      because: 'you signed up for this event',
    },
    /** The payment that arrived after its spots were gone (ruling 7; /legal 3, sent only once Stripe accepted the refund). */
    lateEmail: {
      subject: (event: string) => `Your payment for ${event} was refunded`,
      body: (event: string, charge: number, rail: 'card' | 'bank_debit') => (rail === 'card'
        ? `We could not hold your spots for ${event}, so we have refunded your payment of ${money(charge)} in full, back to the card you paid with. Your card company decides when it shows. No sign-up was made.`
        : `We could not hold your spots for ${event}, so we have refunded your payment of ${money(charge)} in full, back to the bank account you paid from. It takes about 3 business days, and your bank decides when it shows. No sign-up was made.`),
      because: 'you paid for spots at this event',
      /** Stripe refused the refund (or it failed later): the payer is told to write to the club (/legal MUST 5). (not drawn) */
      failedSubject: (event: string) => `About your payment for ${event}`,
      failedBody: (event: string, charge: number, club: string) =>
        `We could not hold your spots for ${event}, so no sign-up was made, and we couldn’t refund your payment of ${money(charge)} automatically. ${club} will refund it to you.`,
      /** The event was cancelled while the family was paying (Session 4A review i: the late email's cancelled variant). */
      cancelledBody: (club: string, event: string, charge: number, rail: 'card' | 'bank_debit') => (rail === 'card'
        ? `${club} has cancelled ${event}, so we could not hold your spots. We have refunded your payment of ${money(charge)} in full, back to the card you paid with. Your card company decides when it shows. No sign-up was made.`
        : `${club} has cancelled ${event}, so we could not hold your spots. We have refunded your payment of ${money(charge)} in full, back to the bank account you paid from. It takes about 3 business days, and your bank decides when it shows. No sign-up was made.`),
      cancelledFailedBody: (event: string, charge: number, club: string) =>
        `${club} has cancelled ${event}, so no sign-up was made, and we couldn’t refund your payment of ${money(charge)} automatically. ${club} will refund it to you.`,
    },
    /** The owners' notice (/legal 4): no payer's name or email. The fee sentence only when our fee was returned. */
    lateNotice: {
      title: (event: string) => `A late payment for ${event} was refunded`,
      body: (charge: number, n: number, club: string, rail: 'card' | 'bank_debit', feeBack: boolean) =>
        `A payment of ${money(charge)} for ${spots(n)} arrived after the spots were released, so we refunded it in full to the ${rail === 'card' ? 'card' : 'bank account'} it came from. No sign-up was made. Stripe’s own fee on the payment is not returned and comes out of ${possessive(club)} balance.${feeBack ? ' FieldLogicHQ’s fee was returned.' : ' FieldLogicHQ’s fee isn’t returned either.'} Nothing for you to do.`,
      /** The event was cancelled while the family was paying (Session 4A review i). */
      cancelledTitle: (event: string) => `A payment for cancelled ${event} was refunded`,
      cancelledBody: (charge: number, n: number, club: string, event: string, rail: 'card' | 'bank_debit', feeBack: boolean) =>
        `A payment of ${money(charge)} for ${spots(n)} arrived after you cancelled ${event}, so we refunded it in full to the ${rail === 'card' ? 'card' : 'bank account'} it came from. No sign-up was made. Stripe’s own fee on the payment is not returned and comes out of ${possessive(club)} balance.${feeBack ? ' FieldLogicHQ’s fee was returned.' : ' FieldLogicHQ’s fee isn’t returned either.'} Nothing for you to do.`,
      failedTitle: (event: string) => `Refund a late payment for ${event}`, // (not drawn) /legal MUST 5
      failedBody: (charge: number, n: number, reason: string) =>
        `A payment of ${money(charge)} for ${spots(n)} arrived after the spots were released. We couldn’t refund it (${reason}). Refund it in full from your Stripe dashboard. No sign-up was made.`, // (not drawn)
    },
    /** A card dispute on an event payment, to the person who answers disputes and the events group (Online payments Stage 1, N1;
     *  not drawn; Session 4 owns the sign-up's state after a loss). */
    dispute: {
      title: (event: string) => `A card payment for ${event} is disputed`, // (not drawn) its rows are the shared DISPUTE_WORDS.item's
    },
    /** The event's box when only families still paying fill it (/legal MUST 7, SHOULD 4). */
    fullForNow: 'Full for now. A spot opens if a family doesn’t finish paying.',
  },
  /** The Mark received window: house league's shipped window, with the event's words (not drawn beyond its title). */
  receive: {
    title: 'Mark received',
    amount: 'Amount',
    amountHint: 'The whole amount for this sign-up. Part payments can’t be recorded.', // (not drawn)
    day: 'Date received',
    how: 'How',
    reference: 'Reference',
    referenceHint: 'Optional. For an e-transfer, its reference number. Don’t type a person’s name.', // (not drawn)
    go: 'Mark received',
    choose: 'Choose…', // (not drawn) the How box's empty choice (house league's)
    putsBack: 'This sign-up’s spots were released. Marking it received puts it back on the list.', // (not drawn)
    cancel: 'Cancel',
    undoTitle: 'Undo Mark received?', // (not drawn)
    undoBody: (day: string | null) => (day === null
      ? 'Its book entries are voided and stay visible. The sign-up is held again, until you mark it received or take it off the list.'
      : `Its book entries are voided and stay visible. The sign-up is held again until ${day}.`), // (not drawn)
    undoBodyEnded: 'Its book entries are voided and stay visible. Its hold has run out, so its spots are released and the family is emailed.', // (not drawn)
    undoGo: 'Undo it', // (not drawn)
    keep: 'Keep it', // (not drawn)
    say: {
      done: 'Marked received.', // (not drawn)
      undone: 'Mark received undone.', // (not drawn)
      noSpots: (n: number) => `Only ${spots(n)} left, so this sign-up can’t go back on the list. Add spots to the event, or refund the family outside FieldLogicHQ.`, // (not drawn) drawing note
      ended: 'This sign-up has ended.', // (not drawn)
      cancelled: 'This event is cancelled.', // (not drawn)
      already: 'This sign-up is already marked received.', // (not drawn)
      notReceived: 'This sign-up isn’t marked received.', // (not drawn)
      refused: 'Choose a date that isn’t in the future, and how it was paid.', // (not drawn)
      closedYear: 'That date is in a closed fiscal year. Choose a date in an open one.', // (not drawn)
    },
  },
} as const;
