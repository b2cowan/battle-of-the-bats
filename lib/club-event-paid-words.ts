/**
 * PAID CLUB EVENTS — every word, club side and family side (Board Ready Stage 5 Part 4, Session 2). Drawing
 * BOARD_READY_STAGE5_P4_DRAWINGS.html tabs 1–5, 8 and 9 (drawn 2026-11-30, ruled "all as recommended"); the reviews
 * docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md and the paid-events /legal review for the email words.
 * Where the drawing and a ruling differ, the ruling's words are here: the fixed refund line is ruling 9's ("cancels or moves"),
 * the non-owner policy line ruling 4's, the keep line /legal's 1c. "Spots", never "places". `// (not drawn)` marks words
 * /marketing still passes. No imports beyond the price module, so every surface reads one copy.
 */
import { money } from './club-event-price';

const count = (n: number) => n.toLocaleString('en-CA');
const people = (n: number) => `${count(n)} ${n === 1 ? 'person' : 'people'}`;
const spots = (n: number) => `${count(n)} ${n === 1 ? 'spot' : 'spots'}`;

export type PayMethod = 'etransfer' | 'cash' | 'cheque' | 'other';
export const PAY_METHODS = ['etransfer', 'cash', 'cheque', 'other'] as const satisfies readonly PayMethod[];

/** The ruled fixed line under every refund policy a family reads (ruling 9, amending 23). */
export const fixedRefundLine = (club: string) => `If ${club} cancels or moves this event, it refunds what you paid.`;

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
    howToPay: 'How families pay',
    howToPayPlaceholder: 'E-transfer to treasurer@yourclub.ca. Put your reference in the message.', // (not drawn) the drawing's example, made the club's own
    howToPayHint: 'Families read this after they sign up.',
    policy: 'Refund policy',
    /** Under the words (refund wording per source, 2026-11-30, drawing tab 4): which words these are. */
    policyHint: 'Your club policy. It covers every paid event.',
    ownPolicyHint: 'Your club’s words for club events. They cover every paid event.',
    changeInSettings: 'Change in Settings',
    familiesAlsoRead: (club: string) => `Families also read: “${fixedRefundLine(club)}”`,
    /** No policy yet: the owner writes it here (ruling 23); anyone else reads ruling 4's line. */
    ownerWritesAbove: 'Write your club policy.',
    ownerWritesUnder: 'Paid events use it unless you write different words for club events in Settings. Anything else without its own words uses it too.',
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
      tax: 'your club’s billing address has a province (it sets the GST/HST rate)', // (not drawn)
      address: 'your public site has a mailing address (the family’s copy names the seller’s address)', // (not drawn) /legal SHOULD 3
    },
  },
  check: {
    price: 'Enter a price from $0.00 to $10,000.00.', // (not drawn)
    holdDays: 'Enter a number of days from 1 to 60.', // (not drawn)
    howToPayLong: 'Keep this to 300 characters.', // (not drawn)
    paidToFree: (n: number) => `${people(n)} signed up at a price, so this event can’t go back to Free.`,
    policyBlank: 'Write the refund policy first.', // (not drawn)
  },
  /** Doors that refuse once money has moved (ruling 8; the Session 2 guard until Session 4 builds refunds). */
  refuse: {
    delete: 'Money has moved on this event. Cancel it instead.',
    cancel: 'Someone has paid for this event, so it can’t be cancelled yet.', // (not drawn) lifted in Session 4
    takeOff: 'This sign-up is marked paid, so it can’t be taken off the list yet.', // (not drawn) lifted in Session 4
    takeOffNote: 'Marked paid, so it stays on the list for now.', // (not drawn) the window's line in place of Take off the list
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
    heldUntil: (n: number, day: string) => `Your ${spots(n)} ${n === 1 ? 'is' : 'are'} held until ${day}`,
    payBy: (club: string) => `Pay ${club} by then. You’ll see how on the next page and in your email.`,
    policy: 'Refund policy',
    hold: 'Hold my spots',
    holding: 'Holding your spots…', // (not drawn)
    freeGo: 'Sign up',
    seller: (club: string) => `Sold by ${club}. FieldLogicHQ provides this page and is not part of the sale.`,
    priceChanged: 'This event’s price or tax changed while you were signing up. Check the new total.', // (not drawn)
  },
  /** After "Hold my spots" (drawing tab 3's last screen). */
  held: {
    title: 'Your spots are held',
    summary: (n: number, day: string, total: number) => `${spots(n)}, held until ${day}. To pay: ${money(total)}.`,
    howTitle: (club: string) => `How to pay ${club}`,
    ifNot: (club: string, day: string, email: string) => `If ${club} hasn’t marked it paid by ${day}, your spots go back. We sent all of this to ${email}.`,
    ifNotNoEmail: (club: string, day: string) => `If ${club} hasn’t marked it paid by ${day}, your spots go back. Open your sign-up now and bookmark it.`, // (not drawn)
  },
  /** "Spots held: {event}" — the family's copy, standing alone (ruling 27, /legal 1; drawing tab 9). */
  heldEmail: {
    subject: (event: string) => `Spots held: ${event}`,
    keep: 'This is your copy of your sign-up. Keep it.',
    line: (n: number, kind: 'adult' | 'child' | 'person', unit: number) =>
      `${count(n)} ${kind === 'adult' ? (n === 1 ? 'adult' : 'adults') : kind === 'child' ? (n === 1 ? 'child' : 'children') : (n === 1 ? 'person' : 'people')} at ${money(unit)}: ${money(n * unit)}`,
    total: (total: number, tax: number, name: string | null) => (tax > 0 && name ? `Total ${money(total)}, which includes ${money(tax)} ${name}.` : `Total ${money(total)}.`),
    heldUntil: (n: number, day: string) => `Your ${spots(n)} ${n === 1 ? 'is' : 'are'} held until ${day}.`,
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
      `Your spots for ${event} on ${day} were released because ${club} did not receive your payment by ${byDay}. If you have already paid, ${contact ? `write to ${contact}` : 'reply to this email'}.`,
    because: 'you held spots for this event',
  },
  /** The cancel notice to a sign-up with spots held, unpaid (/legal 2026-11-30 MUST-FIX 1: never "nothing you need to do"). */
  cancelHeld: (club: string, event: string, when: string) => `${club} has cancelled ${event} (${when}). Nothing is owed. If you have already paid ${club}, reply to this email.`,
  /** Your sign-up (drawing tab 5). */
  mine: {
    heldUntil: (day: string, owed: number) => `Held until ${day}. To pay: ${money(owed)}`,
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
    heldUntilPill: (shortDay: string) => `Held until ${shortDay}`,
    paidPill: 'Paid',
    releasedPill: 'Released', // (not drawn)
    how: { etransfer: 'E-transfer', cash: 'Cash', cheque: 'Cheque', other: 'Other' } as Record<PayMethod, string>,
    noHow: '—',
    released: (n: number) => `Released (${count(n)})`,
    phoneHeld: (n: number, shortDay: string) => `${people(n)}, held until ${shortDay}`,
    phonePaid: (n: number) => `${people(n)}, paid`,
    window: {
      amount: 'Amount',
      includesTax: (cents: number, name: string) => `Includes ${money(cents)} ${name}`,
      payment: 'Payment',
      heldUntil: (day: string) => `Held until ${day}`,
      paysDirect: 'Pays the club directly',
      releasedOn: (day: string) => `Released on ${day}, unpaid`, // (not drawn)
      paidOn: (day: string, how: string) => `Paid ${day} (${how.toLowerCase()})`, // (not drawn)
      markReceived: 'Mark received',
      undo: 'Undo Mark received', // (not drawn)
      marked: (who: string, day: string) => `Marked received by ${who} on ${day}`, // (not drawn)
      undone: (who: string, day: string) => `Undone by ${who} on ${day}`, // (not drawn)
    },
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
    undoBody: (day: string) => `Its book entries are voided and stay visible. The sign-up is held again until ${day}.`, // (not drawn)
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
