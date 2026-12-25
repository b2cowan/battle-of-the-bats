/**
 * CAMPS AND CLINICS — EVERY WORD THEY SAY (Board Ready Stage 7, Session 2). One home, beside Events' own words
 * (`lib/club-events-words.ts`), so the window, the session window, the camp's page, the calendar, the public page and the routes
 * cannot spell a thing two ways. The drawn words are the Session 1 drawing's after its /marketing pass
 * (BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html, tabs 2 and 3); the GST/HST warnings are /accounting's, verbatim. Words for checks the
 * drawing doesn't show are marked (not drawn) for /marketing.
 *
 * Words (build prompt): "spots", never "places"; "Public site"; "Sessions"; "Add a session" on both title and button.
 * Dates and times are the product's own formatters (formatEventDateRange, formatTimeRange), never the drawing's "to" spelling,
 * so a camp's days read as every other event's do (one spelling everywhere).
 */
import { possessive } from './utils';
import type { ClubEventKind } from './club-events';

const count = (n: number) => n.toLocaleString('en-CA');

/** Where a camp can be changed to (owner 2026-12-18): the kind as a phrase. */
const KIND_PHRASE: Partial<Record<ClubEventKind, string>> = { banquet: 'a banquet', agm: 'an AGM', champs_day: 'a champs day', other: 'an event' };

export const CAMP_WORDS = {
  sessions: 'Sessions',
  addSession: 'Add a session',
  /** The door under the list (the drawing's "＋ Add a session"). */
  addSessionDoor: '＋ Add a session',
  /** (not drawn) An existing session's window: its name is the title, the camp's the eyebrow. */
  saveSession: 'Save the session',
  removeSession: 'Remove this session',
  /** (not drawn) The window's Cancel. */
  cancel: 'Cancel',
  /** Under the list: "The camp runs Jul 5–16, 2027, from its sessions." */
  runsFrom: (kind: ClubEventKind, span: string) => `The ${kind === 'clinic' ? 'clinic' : 'camp'} runs ${span}, from its sessions.`,
  /** (not drawn) Before the first session. */
  noSessionsYet: 'Add the first session. Its days and time are the camp’s.',
  sessionCount: (n: number) => `${count(n)} ${n === 1 ? 'session' : 'sessions'}`,
  /** A row's trail on the admin list: "24 spots". */
  spots: (n: number) => `${count(n)} ${n === 1 ? 'spot' : 'spots'}`,
  venueHint: 'From your venues. Every session is held here.',
  /** Changing a saved camp into another kind removes its sessions: the one question (owner 2026-12-18, the words as proposed). */
  leave: {
    title: (kind: string) => `Change this to ${KIND_PHRASE[kind as ClubEventKind] ?? 'an event'}?`,
    body: (sessions: number) => `This removes its ${CAMP_WORDS.sessionCount(sessions)}, and any field time held for them is let go.`,
    go: 'Change it',
    keep: (kind: string) => `Keep the ${kind === 'clinic' ? 'clinic' : 'camp'}`,
  },

  session: {
    name: 'Name',
    nameHint: 'Week 1, May Tuesdays. Families see it.', // (not drawn)
    run: 'A run of days',
    runHint: 'Every day from the first to the last',
    dates: 'Chosen dates',
    datesHint: 'The days you pick, one at a time', // (not drawn)
    firstDay: 'First day',
    lastDay: 'Last day',
    addDate: 'Add a date', // (not drawn)
    removeDate: (day: string) => `Remove ${day}`, // (not drawn)
    time: 'Time each day',
    to: 'to',
    spots: 'Spots',
    price: 'Price',
    priceHint: 'Leave blank for a free session.', // (not drawn)
    earlyPrice: 'Early-bird price',
    earlyPriceHint: 'Until the camp’s early-bird date. Leave blank for none.',
    deposit: 'Deposit',
    depositHint: 'Optional. Leave blank to ask for all of it.',
  },

  check: {
    // (not drawn) the session window's own checks
    name: 'Give the session a name.',
    nameLong: 'Keep the name to 60 characters.',
    firstDay: 'Choose the first day.',
    lastDay: 'Choose the last day.',
    lastBeforeFirst: 'The last day can’t be before the first.',
    runLong: 'A run of days can be up to 120 days. Make it two sessions.',
    dates: 'Add at least one date.',
    datesMany: 'A session can have up to 120 dates.',
    startTime: 'Choose when each day starts.',
    endTime: 'Choose when each day ends.',
    endBeforeStart: 'The end has to be after the start.',
    spots: 'Enter the spots, from 1 to 5,000.',
    price: 'Enter a price like 225.00, or leave it blank.',
    earlyPrice: 'Enter an early-bird price like 200.00, or leave it blank.',
    earlyNotLower: 'The early-bird price has to be less than the price.',
    // (not drawn) the camp's own checks
    sessions: 'Add a session.',
    sessionFix: 'A session needs fixing. Open it to see what.',
    earlyBirdNeeded: 'Choose the early-bird date: a session has an early-bird price.',
    earlyBirdAfter: 'The early-bird date has to be on or before the first day.',
    deposit: 'Enter a deposit like 50.00, or leave it blank.',
    depositHigh: 'The deposit can’t be more than the price, or the early-bird price when there is one.', // (not drawn)
    restDueNeeded: 'Choose when the rest is due.',
    restDueAfter: 'The rest has to be due on or before the first day.',
    day: 'Use a real date.',
    signUpByAfter: 'Sign up by needs to be on or before the day the last session starts.', // (not drawn)
    kindLocked: 'This event has sign-ups or money, so it stays what it is.',
    needsASession: 'A camp or clinic keeps at least one session.',
    /** Session 3 (mig 666): "Offer a freed spot for N days", 1 to 14 (C9). */
    offerDays: 'Enter a whole number of days, 1 to 14.', // (not drawn)
    /** mig 666 `club_event_sessions_set` has_signups: a session with anyone on it stays (Cancel this session instead). */
    hasSignups: (session: string) => `${session} has children signed up, so it can’t be removed. Cancel it instead.`, // (not drawn)
    /** mig 666 spots_below: "86 people are signed up already. Spots can't go below 86." in a camp's words. */
    spotsBelow: (session: string, held: number) => `${held} ${held === 1 ? 'child holds' : 'children hold'} a spot in ${session}. Spots can’t go below ${held}.`, // (not drawn)
  },

  window: {
    whoFor: 'Who it’s for',
    bornHint: 'Birth years. Leave a box empty for no limit on that side.',
    overnight: 'Overnight',
    overnightHint: 'Children sleep at the camp.',
    paying: 'Paying',
    earlyBirdUntil: 'Early bird until',
    earlyBirdHint: 'Each session’s early-bird price is set on the session.',
    restDue: 'The rest is due by',
    restDueHint: 'A child accepted after this day pays all of it when accepted.',
    /** Session 3 (drawing tab 2's Sign-up block). */
    signupHead: 'Sign-up',
    takeSignups: 'Take sign-ups on the camp’s page',
    takeSignupsHint: 'Families sign up with no account and get a link to their sign-up.',
    autoAccept: 'Accept sign-ups while there are spots',
    autoAcceptHint: 'Off: you approve each child on Sign-ups. On: a child is accepted while their session has a spot left.',
    signUpBy: 'Sign up by',
    signUpByHint: 'Blank: sign-ups close when the last session starts. A session that has started takes no more.', // (not drawn) owner 2026-12-25
    offerFor: 'Offer a freed spot for',
    offerDaysUnit: (n: number) => (n === 1 ? 'day' : 'days'),
    questionsLater: 'You add your own questions on the camp’s page after you add it. Every camp form starts with the guardian line.',
    /** The foot beside Add event: "2 sessions, 48 spots". */
    foot: (sessions: number, spots: number) => `${CAMP_WORDS.sessionCount(sessions)}, ${CAMP_WORDS.spots(spots)}`,
  },

  tax: {
    head: 'GST/HST',
    exempt: 'Exempt',
    exemptHint: 'Camps and clinics for children 14 and under are usually exempt. Choose Taxable only if your accountant says this one is.',
    taxable: (name: string, pct: string) => `Taxable · ${name} ${pct}%`, // dot-join-ok: drawn (tab 2, the GST/HST choice)
    taxableNoRate: 'Taxable',
    /** Owner rulings 2026-12-21: the venue's province sets the rate, and the prices include it (as paid events, their ruling 29). */
    taxableHint: (province: string, venue: string) => `${possessive(province)} rate, where ${venue} is. Your prices include it.`, // the first sentence is drawn
    /** Once a payment is in (paid, or clearing), the camp keeps its choice: the receipts and the books already say it. */
    locked: 'Once anyone has paid, this can’t change for this camp.',
    /** No province on the venue: the club's own, said, never a block. */
    taxableHintClub: (venue: string | null) => venue
      ? `Your club’s rate, from the address on your billing. If ${venue} is in another province, set the province on the venue. Your prices include it.`
      : 'Your club’s rate, from the address on your billing. Your prices include it.', // (not drawn)
    /** Owner ruling 2026-12-21 (Session 5 second half, item 8): a Taxable camp held in a province with its own sales tax. A warning,
     *  never a refusal. `province` is its name ("Québec"). */
    // /accounting S5B (2026-12-23): Québec's QST and Saskatchewan's PST usually follow GST on a camp fee; BC's PST and Manitoba's RST
    // usually don't apply to one. `code` is the province's two letters.
    ownSalesTax: (province: string, { tax, followsGst }: { tax: string; followsGst: boolean }, gstPct: string) =>
      `${province} has its own sales tax (${tax}). Only the ${gstPct}% GST is collected on this camp. ` + (followsGst
        ? `In ${province}, ${tax} usually applies when GST does, so your club may owe it out of the price. Ask your accountant.`
        : `${tax} doesn’t usually apply to camp fees. If it does, it’s your club’s to handle.`),
    // /accounting's warning words (drawing tab 2), verbatim. Never a block; the default never flips.
    olderYears: 'Some of these birth years are 15 or older. A camp mostly for children 15 and older is usually taxable. Ask your accountant.',
    overnight: 'Camps with sleepovers are usually taxable, at any age. If the children sleep over for much of the camp, choose Taxable. One overnight trip inside a day camp may not be; ask your accountant.',
    oneSession: 'A one-session clinic may not count as a series of classes; ask your accountant.',
  },

  page: {
    whoFor: 'Who it’s for',
    paying: 'Paying',
    gstHst: 'GST/HST',
    anyAge: 'Any age', // (not drawn)
    dayCamp: 'day camp',
    overnightCamp: 'overnight camp',
    overnight: 'overnight',
    /** "$50.00 deposit a session · the rest by Mon, Jun 28" */
    deposit: (amount: string, due: string) => `${amount} deposit a session · the rest by ${due}`, // dot-join-ok: drawn (tab 2, About the camp)
    /** Sessions that ask different deposits (or some none): each is on its session's row. */
    deposits: (due: string) => `Deposits by session · the rest by ${due}`, // (not drawn) dot-join-ok: the drawn line's shape
    /** A row's price where the sessions' deposits differ, the club's and the public page's: "$225.00, $50.00 deposit". */
    withDeposit: (price: string, deposit: string) => `${price}, ${deposit} deposit`, // (not drawn)
    allOfIt: 'All of it once a child is accepted', // (not drawn)
    free: 'Free',
    /** "$225.00, $200.00 until May 31" (the admin row, drawn). */
    priceWithEarly: (price: string, early: string, until: string) => `${price}, ${early} until ${until}`,
  },

  public: {
    sessions: 'Sessions',
    /** "For children born 2015–2019 · day camp" */
    forWhom: (born: string | null, day: string | null) =>
      [born ? `For children ${born}` : null, day].filter(Boolean).join(' · '), // dot-join-ok: drawn (tab 3, the meta line)
    /** "$200.00 until May 31, then $225.00" (C16) */
    earlyBird: (early: string, until: string, price: string) => `${early} until ${until}, then ${price}`,
    /** The money line (drawing tab 3): nothing is owed until a child is accepted. */
    owedDeposit: (deposit: string, due: string) => `Nothing is owed until your child is accepted; then a ${deposit} deposit a session, and the rest by ${due}.`,
    owedDeposits: (due: string) => `Nothing is owed until your child is accepted; then each session’s deposit, and the rest by ${due}.`, // (not drawn)
    owedAll: 'Nothing is owed until your child is accepted.', // (not drawn)

  },

  /** The calendar's and a team schedule's title for one session day: "Summer skills camp · Week 1". */
  dayTitle: (camp: string, session: string) => `${camp} · ${session}`, // dot-join-ok: drawn (tab 3, the calendar)
  everyDay: 'Every day',
  saveFailed: 'That didn’t save. Try again.',
} as const;
