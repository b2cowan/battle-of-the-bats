/**
 * THE CLUB'S SPONSORSHIPS — every word the place shows (Board Ready Stage 6, Part 1). Drawn in round 1 tabs 1, 2, 8 and
 * round 2 tabs 1 and 3 (owner rulings 2026-11-22); the words ask 15 ruled ("Sponsorships", "Deals", "Packages", "Sponsors",
 * "Setup", "Shows on") are the drawing's, verbatim. Lines the drawings did not draw are marked DRAFT for the /marketing
 * pass. One spelling everywhere: "e-transfer" in a sentence, "E-transfer" at the start of a label (round 2 ask 6). Never
 * "donation", "gift", "tax receipt", nor "advertising" for a banner or web placement (§9, the 2026-11-22 hint ruling).
 * Pure and client-safe.
 */
import type { SponsorPlaceKind } from './club-sponsorships';
import { money } from './online-payment-words';
import { pluralize, possessive } from './utils';

export const SPONSORSHIPS_WORDS = {
  place: 'Sponsorships',
  loading: 'Loading sponsorships…',
  tabs: { deals: 'Deals', packages: 'Packages', sponsors: 'Sponsors', report: 'Report', setup: 'Setup' },

  // ── Deals, before any package exists (round 1 tab 1) ──
  ready: {
    title: 'Get ready to sell sponsorships',
    done: (n: number) => `${n} of 3 done`,
    doneChip: 'Done',
    invoice: 'Your invoice details',
    invoiceCaption: 'Your club’s mailing address, how businesses pay you, and whether you charge GST/HST',
    firstPackage: 'Make your first package',
    firstPackageCaption: 'What a business gets, what it costs and how many you have',
    form: 'Your sponsorship form',
    formCaption: 'It already asks for the business’s details and logo. Add your own questions.',
    formCaptionPhone: 'Add your own questions',
    after: 'Once you have a package, this tab lists your deals.',
    already: (n: number) => `You already have ${n} ${n === 1 ? 'sponsor' : 'sponsors'} on your website`,
    alreadyBody: 'They keep showing as they are. They’re on the Sponsors tab.',
    alreadyBodyPhone: 'They keep showing as they are.',
    alreadyDoor: 'Sponsors',
  },
  // DRAFT: Deals once a package exists, before Part 2 builds offering a deal.
  noDeals: 'No deals yet. Once you offer one, it’s listed here.',

  // ── Packages (round 1 tab 2; "Full" grey, round 2 ask 5) ──
  packages: {
    add: 'Add a package',
    colPackage: 'Package',
    colShowsOn: 'Shows on',
    colPrice: 'Price',
    colTaken: 'Taken',
    taken: (taken: number, of: number | null) => (of == null ? `${taken} taken` : `${taken} of ${of}`),
    takenPhone: (taken: number, of: number | null) => (of == null ? `${taken} taken` : `${taken} of ${of} taken`),
    full: 'Full',
    archived: 'Archived',
    takenCounts: '“Taken” counts open offers too, so nothing is promised twice.',
    // DRAFT: no package yet (the drawing's checklist covers Deals; this tab's own empty line).
    empty: 'No packages yet. A package says what a business gets, what it costs and how many you have.',
    showArchived: (n: number) => `Show ${n} archived`,
    hideArchived: 'Hide archived',
  },
  pkg: {
    eyebrow: 'Packages',
    addTitle: 'Add a package',
    name: 'Name',
    price: 'Price',
    priceHint: 'Before GST/HST.',
    howMany: 'How many',
    howManyHint: 'Leave it empty for no limit.',
    noLimit: 'No limit',
    // "For" became "Shows on" (Sponsorship deals on several places, P1 A, 2026-12-04): the Offer window's word, everywhere.
    showsOn: 'Shows on',
    /** The five kinds as a package names them: its Shows on fields, its read view, the Packages list. */
    kindLabel: {
      club: 'The club', division: 'A house-league division', team: 'A house-league team', tournament: 'A tournament', event: 'A club event',
    } satisfies Record<SponsorPlaceKind, string>,
    addPlace: 'Add a place',
    /** Each place's field, for a screen reader (the list has one visible label, Shows on). */
    placeField: (n: number) => `Shows on, place ${n}`,
    removePlace: (n: number, kind: string) => `Remove place ${n}, ${kind}`,
    // Several places (drawing tab 2, marker 2). DRAFT for /marketing.
    placesHint: (which: string) => `Each deal picks ${which}. A change here applies to new offers only.`,
    pickWhich: {
      division: ['which division', 'which divisions'],
      team: ['which team', 'which teams'],
      tournament: ['which tournament', 'which tournaments'],
      event: ['which event', 'which events'],
    } satisfies Record<Exclude<SponsorPlaceKind, 'club'>, readonly [string, string]>,
    /** Where the logo shows, one phrase per kind (one of it, several of it), joined for a package with several places. */
    logoWhere: {
      club: ['your home page', 'your home page'],
      division: ['the division’s pages', 'the divisions’ pages'],
      team: ['your About page', 'your About page'],
      tournament: ['at the foot of the tournament’s Overview', 'at the foot of the tournaments’ Overviews'], // §7a ruling 9
      event: ['the event’s page', 'the events’ pages'],
    } satisfies Record<SponsorPlaceKind, readonly [string, string]>,
    logoHintSeveral: (where: string) => `${where}, from the day the deal is paid until its last day.`, // DRAFT (drawing tab 2)
    logoReadWhere: {
      club: ['the home page', 'the home page'],
      division: ['the division’s pages', 'the divisions’ pages'],
      team: ['the About page', 'the About page'],
      tournament: ['the tournament’s page', 'the tournaments’ pages'],
      event: ['the event’s page', 'the events’ pages'],
    } satisfies Record<SponsorPlaceKind, readonly [string, string]>,
    logoReadSeveral: (where: string) => `Your logo on our website (${where})`, // drawing tab 2 marker 4
    logoCaptionSeveral: (where: string) => `Logo on ${where}`, // drawing tab 2 marker 7
    logoCaptionCount: (n: number) => `Logo on ${n} places`, // drawing tab 2 marker 7
    errClubOnce: 'The club can be on a package once.', // DRAFT for /marketing
    errPlacesMax: 'A package shows on 10 places at most.', // DRAFT for /marketing
    forHint: {
      club: 'Every deal is for the whole club.', // /marketing 2026-11-22
      division: 'Each deal picks which division.',
      team: 'Each deal picks which team.', // DRAFT
      tournament: 'Each deal picks which tournament.', // /marketing 2026-11-27
      event: 'Each deal picks which event.', // DRAFT (Stage 5D)
    } satisfies Record<SponsorPlaceKind, string>,
    showsUntil: 'Shows until',
    showsUntilHint: 'Each deal starts with this last day.',
    noShowsUntil: 'No last day',
    included: 'What’s included',
    logoSwitch: 'Your logo on our website',
    logoHint: {
      club: 'On your home page, from the day the deal is paid until its last day.', // DRAFT (the division line is drawn)
      division: 'On the division’s pages, from the day the deal is paid until its last day.',
      team: 'On your About page, from the day the deal is paid until its last day.', // DRAFT (owner 2026-11-22: About only)
      tournament: 'At the foot of the tournament’s Overview, from the day the deal is paid until its last day.', // §7a ruling 9
      event: 'On the event’s page, from the day the deal is paid until its last day.', // DRAFT (Stage 5D)
    } satisfies Record<SponsorPlaceKind, string>,
    logoRead: {
      club: 'Your logo on our website (the home page)',
      division: 'Your logo on our website (the division’s pages)',
      team: 'Your logo on our website (the About page)',
      tournament: 'Your logo on our website (the tournament’s page)', // §7a ruling 9: one page
      event: 'Your logo on our website (the event’s page)', // DRAFT (Stage 5D)
    } satisfies Record<SponsorPlaceKind, string>,
    // The row's grey line on Packages (round 1 tab 2: "Logo on the division’s pages · named division · field banner").
    logoCaption: {
      club: 'Logo on the home page',
      division: 'Logo on the division’s pages',
      team: 'Logo on the About page',
      tournament: 'Logo on the tournament’s page',
      event: 'Logo on the event’s page',
    } satisfies Record<SponsorPlaceKind, string>,
    addItem: 'Add an item',
    itemLabel: (n: number) => `Item ${n}`,
    removeItem: (text: string) => `Remove “${text}”`,
    itemPlaceholder: 'A field banner at the main diamond',
    includedHint: 'Listed on the offer, the invoice, and the delivery checklist.',
    document: 'Sponsorship document',
    documentHint: 'Optional. The business can open it from their link. A PDF up to 8 MB.',
    addDocument: 'Add a PDF',
    replace: 'Replace',
    removeDocument: 'Remove',
    cancel: 'Cancel',
    addButton: 'Add package',
    adding: 'Adding…',
    edit: 'Change this package',
    done: 'Done',
    priceRead: 'Before GST/HST',
    takenBy: 'Taken by',
    noneTaken: 'No deals for this package yet.', // DRAFT
    fullNudge: 'Both places are taken.',
    fullNudgeN: (n: number) => (n === 2 ? 'Both places are taken.' : `All ${n} places are taken.`),
    fullNudgeBody: (paid: number, offered: number) =>
      `${[paid ? `${paid} paid` : '', offered ? `${offered} offered` : ''].filter(Boolean).join(', ')}. To offer another, withdraw an offer or raise How many.`,
    archive: 'Archive this package',
    unarchive: 'Bring this package back',
    archiveAsk: (name: string) => `Archive ${name}?`,
    archiveBody: 'It leaves the list and can’t be offered. Deals made with it keep it as it was. You can bring it back.', // /marketing 2026-11-22
    archiveButton: 'Archive',
    errName: 'Give the package a name.',
    errPrice: 'Enter a price, like 1,000.00.',
    errHowMany: 'How many is a whole number from 1 to 999, or empty.',
    errItem: 'An item can’t be empty.',
    errItems: 'A package lists at most 20 items.',
    errPdf: 'The document must be a PDF up to 8 MB.',
  },

  // ── Sponsors (round 1 tab 8) ──
  sponsors: {
    search: 'Search sponsors',
    add: 'Add a sponsor',
    showing: 'Showing',
    notShowing: 'Not showing',
    dealChip: 'Deal',
    endedChip: 'Ended',
    noLogo: 'No logo',
    until: (day: string) => `until ${day}`,
    noLastDay: 'no last day',
    lastDayWas: (day: string) => `Last day was ${day}`,
    shownNowhere: 'Not showing anywhere yet', // /marketing 2026-11-22
    homeCount: (n: number) => `Showing ${n} of 20 places on your home page.`,
    // Stage 5 (5B): the one quiet counting line under homeCount. DRAFT until /marketing reads it.
    // /marketing 5C: "next visit" made a page open a visit; a page open is not a visit or a person.
    countingStarts: 'Counting starts the next time one of your pages is opened.',
    countingSince: (day: string, clicks: number, thisYear: boolean) =>
      `Counting started ${day}. ${clicks === 0 ? 'No clicks yet' : `${pluralize(clicks, 'click')} so far`}${thisYear ? ' this fiscal year' : ''}.`,
    empty: 'No sponsors yet. A business you add here shows where you choose, until its last day.', // DRAFT
    noMatch: 'No sponsor matches that search.', // DRAFT
    atCap: 'Your list holds 100 sponsors. Remove one to add another.', // DRAFT
    // Stage 5 (5C, drawing tab 8): a sponsor whose only live places are tournaments, on a plan without sponsors on
    // tournament pages, shows nowhere. The drawing's "The tournament’s plan…" named the wrong plan (it is the club's);
    // /marketing 5C: no plan named, no upgrade pitch. (Every plan with Sponsorships shows them today: a safeguard.)
    notShowingGated: 'Tournament pages don’t show sponsors on your plan',
  },

  // ── Report (Club Website Stage 5, Session 5C; drawing tab 6, words tab 10 and plan §10, S6, S9) ──
  // Never "people", "views", "reach" or "impressions"; never a rate; never a bare zero (a dash carries its reason).
  report: {
    figClicked: 'Clicked',
    figClickedCaption: 'Clicks are the number that tells sponsors apart',
    figClickedCaptionPhone: 'Clicks tell sponsors apart',
    figCounted: 'Sponsors counted',
    ofShowing: (n: number) => `of ${n} showing`,
    noClicksYet: 'No clicks yet',
    // /legal 5C SHOULD 5: a sponsor with no web address has nothing to click — its dash says so, never "yet".
    noLinkToClick: 'No website address to click',
    began: (day: string) => `Counting began ${day} for the whole club. Page opens belong to the page, not to a sponsor, so don’t add the column up. Open a sponsor for a page you can print or send.`,
    beganPhone: (day: string) => `Counting began ${day} for the whole club. Page opens belong to the page, not to a sponsor, so don’t add them up. Open a sponsor for a page you can print or send.`,
    colBusiness: 'Business',
    colShowsOn: 'Shows on',
    colOpens: 'Page opens',
    colClicked: 'Clicked',
    colSince: 'Counting since',
    counted: 'Counted',
    notCounted: 'Not counted',
    shared: 'shared with other sponsors',
    noOpensYet: 'No page opens yet',
    // /review 5C: "yet" only while more can come (an ended placement, a finished year, a row with clicks but no open).
    noOpens: 'No page opens', // DRAFT
    noClicks: 'No clicks', // DRAFT
    endedBefore: 'Ended before counting began',
    countingSince: (day: string) => `Counting since ${day}`,
    pageOpens: (n: string, one: boolean) => `${n} page ${one ? 'open' : 'opens'}`,
    clicked: (n: string) => `${n} clicked`,
    open: (name: string) => `Open ${possessive(name)} report`,
    // The 5B carry: anyone can send a note and there is no ceiling, so the numbers can go UP as well as down ("raise or
    // lower", never "runs low"). /legal 5C SHOULD 3: the club makes the representation, so it is told what the browser
    // mark does not reach and that nothing caps a count.
    footnote: (day: string) => `A page open is counted each time a page that names the sponsor is opened. It is not a count of people: the same person opening a page twice counts twice, and it does not say the page was scrolled to the sponsor. Each sponsor on a page gets that page’s full count of page opens. Counted from ${day}; nothing earlier was counted. Search-engine robots, ad blockers and repeat visits can raise or lower the numbers. A browser where you have opened your admin is left out. Other devices, a cleared browser and your club’s own web address are counted, and anyone can add to a count, since nothing caps it. The counts are not audited and are provided as counted.`,
    nothingCounted: 'Nothing was counted in this fiscal year',
    nothingCountedSub: (day: string) => `Counting began ${day}. Every sponsor is on the Sponsors tab.`,
    noSponsors: 'No sponsors showing yet',
    noSponsorsSub: 'A sponsor shows where you choose, until its last day. Add one on the Sponsors tab and counting starts the day it shows.',
    goToSponsors: 'Go to Sponsors',
    notStarted: 'Nothing counted yet', // DRAFT
  },

  // ── The sponsor's one page (Stage 5, 5C; drawing tab 7, S12 A, S18 A: no "What the club delivered") ──
  sponsorPage: {
    sentNowhere: 'Nothing here is sent anywhere',
    sentNowhereSub: 'This is the page that prints, always at letter width. Print it or save it as a PDF, then send it yourself.',
    sentNowhereSubPhone: 'Print it or save it as a PDF, then send it yourself. The printed page is always letter width, whatever the screen.',
    print: 'Print or save as PDF',
    nothingYet: 'Nothing to report yet',
    nothingYetSub: (name: string, day: string) => `Counting began for ${name} on ${day}, and no page has been opened since. A page with no numbers is not worth sending.`,
    nothingInYear: (name: string) => `Nothing was counted for ${name} in this fiscal year. A page with no numbers is not worth sending.`, // DRAFT
    subtitle: (year: string) => `Sponsor report, fiscal year ${year}`,
    range: (from: string, to: string) => (from === to ? `Counted on ${from}` : `Counted from ${from} to ${to}`), // /design 5C: one day reads as one
    colPages: 'Pages that named you',
    colOpens: 'Page opens',
    colClicked: 'Clicked',
    total: 'Total',
    clickedSmall: 'clicked',
    home: 'The club’s home page',
    about: 'The club’s About page',
    division: (name: string) => `${name} division page`, // DRAFT
    tournament: (name: string) => `${name} tournament page`,
    event: (name: string) => `${name} event page`, // DRAFT (Stage 5D)
    divisionGone: 'A division page since removed', // DRAFT
    tournamentGone: 'A tournament page since removed', // DRAFT
    eventGone: 'An event page since removed', // DRAFT (Stage 5D)
    notesTitle: 'What these numbers are',
    notes: (day: string) => [
      'A page open is counted each time a page that names you is opened. It is not a count of people: the same person opening a page twice counts twice, and it does not say the page was scrolled to your name.',
      'A click is counted each time someone clicks or taps your name or logo, even if your own page does not load.',
      'Each sponsor on a page gets that page’s full count of page opens.',
      // /legal 5C MUST 1: the CLUB's start day (a later year's first day would make "nothing earlier" false); SHOULD 4:
      // the club's website counted it (FieldLogicHQ is the tool, never a third party vouching for the number).
      `Counting for this club began on ${day}; nothing earlier was counted. Counted by the club’s website, which runs on FieldLogicHQ. Search-engine robots, ad blockers, browsers with scripts turned off and repeat visits can raise or lower the numbers. Visits by the club’s own members can be included. The counts are not audited. They are provided as counted, with no promise that they are complete or exact.`,
    ],
    byline: (club: string, day: string, contact: string | null) => `Prepared by ${club} on ${day}.${contact ? ` Questions: ${contact}` : ''}`,
  },
  // ── A place said in a list (Public tournament pages §7a rulings 7–8; /marketing 2026-11-27): the Sponsors tab's caption,
  // its window and "Shows on" picker, and a tournament's Sponsors section all say a place, and a place's last day, these ways.
  placeSaid: {
    until: (day: string) => `Until ${day}`,
    finished: (name: string) => `${name}, finished`,
    ended: (name: string) => `${name}, ended`,
    cancelled: (name: string) => `${name}, cancelled`,
    count: (n: number) => `${n} places`,
    and: (a: string, b: string) => `${a} and ${b}`,
  },
  sponsor: {
    eyebrow: 'Sponsors',
    addTitle: 'Add a sponsor',
    name: 'Name',
    namePlaceholder: 'Harbour Dental',
    logo: 'Logo',
    link: 'Link',
    linkPlaceholder: 'https://',
    showsOn: 'Shows on',
    lastDay: 'Last day',
    lastDayHint: 'Families see the sponsor through this day, then it leaves by itself.',
    noLastDay: 'No last day',
    showElsewhere: 'Show it somewhere else too',
    removePlace: 'Remove this place', // DRAFT
    fromDeal: (pkg: string, invoice: string | null) => `From the deal · ${pkg}${invoice ? `, invoice ${invoice}` : ''}. Change the place or the last day on the deal.`,
    // Until Part 2 names the deal's package and invoice in this line (`fromDeal`).
    fromDealShort: 'From a deal. Change the place or the last day on the deal.',
    dealDoor: 'Deal',
    noRemove: 'Remove isn’t offered while a deal shows this sponsor. Withdraw or end the deal first.',
    // Part 2 (DRAFT): a business with any deal, withdrawn ones too, stays (its offers and invoices are on record).
    noRemoveDeals: 'Remove isn’t offered for a business with a deal, even a withdrawn one. Its offers and invoices stay on record.',
    remove: 'Remove sponsor',
    removeAsk: (name: string) => `Remove ${name}?`,
    removeBody: 'They leave every page they show on. Their logo is deleted.', // DRAFT
    removeButton: 'Remove',
    addButton: 'Add sponsor',
    edit: 'Change this sponsor',
    errName: 'Give the sponsor a name.',
    errLink: 'A link starts with https://',
    errLastDay: 'Pick a last day, or leave it empty.',
    errTarget: 'Pick which one it shows on.',
    errTwice: 'This sponsor already shows there.',
    errHomeFull: 'Your home page shows 20 sponsors at most. Remove one, or give one a last day, first.', // /marketing 2026-11-22
    // Public tournament pages §7a ruling 6: the home's words, for a tournament's strip (both doors refuse the same way).
    errTournamentFull: 'This tournament shows 20 sponsors at most. Remove one, or give one a last day, first.',
    // §7a ruling 7 (/marketing 2026-11-27): the Sponsors tab's pick list already leaves a finished tournament out; this is the server's word.
    errFinished: 'That tournament is finished, so no sponsor can be added to it.',
    errCap: 'Your list holds 100 sponsors. Remove one to add another.', // DRAFT
  },

  // ── Setup ──
  setup: {
    // DRAFT: the Setup tab itself was not drawn; its two rows are the checklist's own words.
    invoice: 'Invoice details',
    invoiceCaption: 'Your club’s mailing address, how businesses pay you, and whether you charge GST/HST',
    form: 'Sponsorship form',
    formCaption: 'The business’s details and logo come first. Add your own questions.',
    // DRAFT (Club seats Stage 2, ruling 4): each row's saved answer, in its own column. Invoice details is "done" once the
    // mailing address is in (`invoiceDetailsDone`: sending waits on it, ask 13).
    invoiceReady: 'Ready to send invoices',
    invoiceNeeds: 'Needs your mailing address',
    formAnswer: (n: number) => (n === 0 ? 'The business’s details and logo only' : `${n} ${n === 1 ? 'question' : 'questions'} of your own`),
  },
  invoice: {
    eyebrow: 'Setup',
    title: 'Invoice details',
    edit: 'Change invoice details',
    done: 'Done',
    mailing: 'Mailing address',
    mailingSub: 'On every invoice and at the foot of every offer email',
    mailingPlaceholder: '200 Park Road, Riverdale ON K0A 1B0',
    gst: 'GST/HST',
    gstSub: 'Each deal has a “Charge HST” switch, off until you turn it on',
    registeredRead: (number: string) => `Registered · ${number}`,
    notRegistered: 'Not registered',
    registered: 'Registered for GST/HST',
    number: 'GST/HST number',
    numberPlaceholder: '81234 5678 RT0001',
    etransfer: 'By e-transfer to',
    etransferPlaceholder: 'treasurer@yourclub.ca',
    cheques: 'Cheques payable to',
    due: 'Payment due',
    dueRead: (days: number) => (days === 0 ? 'On receipt' : `${days} days after the invoice`),
    dueLabel: 'Days to pay',
    dueHint: 'Days after the invoice. 0 means on receipt.', // DRAFT
    contact: 'Contact for sponsors',
    contactName: 'Name',
    contactEmail: 'Email',
    notSet: 'Not set yet', // DRAFT
    taxHint: 'Whether GST/HST applies to a sponsorship depends on what the business gets and on your club. Ask your accountant.',
    numberHint: 'The number is checked for its form (9 digits, RT, 4 digits). Until a mailing address is set, offers can’t be sent.',
    lockLine: 'The owner, admins and the treasurer change these. They’re on every invoice and offer email, and the contact prints on each sponsor report. Use an address the club is happy to publish; a PO box works.',
    errNumber: 'A GST/HST number is 9 digits, RT and 4 digits, like 81234 5678 RT0001.',
    errNumberNeeded: 'Add your GST/HST number to say you’re registered.',
    errEmail: 'Enter an email address, like treasurer@yourclub.ca.',
    errMailing: 'A mailing address is up to 300 characters.',
    errDue: 'Days to pay is a whole number from 0 to 120.',
  },
  formScreen: {
    title: 'Sponsorship form',
    fixedTitle: 'Every business is asked',
    fixed: [
      'Business name, as it should appear (required)',
      'Contact name (required)',
      'Email (required)',
      'Business address (required when you charge GST/HST)',
      'Phone',
      'Website',
      'Their logo (can come later)',
    ],
    fixedHint: 'These come first on the business’s page, and you can’t remove them.', // DRAFT
    lede: 'Businesses answer these after the details above, in this order.', // DRAFT
    noQuestionsLine: 'Every business is already asked for the details above. Add a question to ask for more.', // DRAFT
    refused: 'The sponsorship form isn’t open to you. The club’s owner can give you access.', // /marketing 2026-11-22
  },

  // ── The Payouts card's sponsorship row (round 2 tab 1) ──
  payouts: {
    registrationsLabel: 'Processing fee on registrations',
    sponsorshipsLabel: 'Processing fee on sponsorships',
    sponsorPays: 'The sponsor pays it',
    sponsorPaysHint: 'Added to what the sponsor pays by card, as its own line, with your GST/HST on it when the deal charges GST/HST. You receive the full invoice.',
    clubPays: 'The club pays it',
    clubPaysHint: 'The sponsor pays its invoice to the cent. The processing fee comes out of the payment and shows in your books as Payment processing. This is the default.',
    // /legal's re-check wording (owner ruled 2026-11-22, walk §560 call D1): the cost ceiling, and Québec's ban said plainly.
    capHint: 'Card networks limit what a business may add to a card payment: 2.4% in Canada, never more than the cost of accepting the card, and nothing at all in Québec. This fee can be more than that. Choosing it is your decision and your responsibility.',
    // Stage 6 fixes Part A, ask 6: a refund from the deal never includes the fee; one made in Stripe can.
    refundHint: 'Neither part of the processing fee ever comes back to the club. A refund from the deal also leaves out any fee the sponsor paid. To give them that back too, refund everything they paid in your Stripe dashboard, then finish it on the deal.',
    cardOnlyHint: 'Only a card payment carries a fee. A cheque or e-transfer never does.',
    read: { sponsor: 'The sponsor pays it: it’s added to what the sponsor pays by card', club: 'The club pays it: it comes out of each payment' },
    // Round 2 ask 9: the same limit on the registration row, a hint only (wording not drawn; DRAFT for /marketing).
    // Wording /legal 2026-11-22 (the re-check of Part 1): the limit, the cost ceiling, and Québec's ban said plainly.
    registrationCapHint: 'Card networks limit what an organization may add to a card payment: 2.4% in Canada, never more than the cost of accepting the card, and nothing at all in Québec. This fee can be more than that. Choosing to pass it on is your decision and your responsibility.',
  },

  // ── The public site ──
  sponsoredBy: 'Sponsored by',
  // DRAFT: with one division there are no tabs to say which, so the line names it.
  sponsoredByNamed: (division: string) => `${division} · Sponsored by`,
  siteDoor: {
    caption: 'Kept in Sponsorships',
    door: 'Sponsorships',
  },

  // ── Refusals ──
  // Review 2026-11-22: as Families, never given to a member limited to some teams (every sponsor and deal is the club's).
  limitedRow: 'Can’t be given to a member limited to some teams: every sponsor and deal belongs to the whole club.',
  limitedRefusal: 'Sponsorships can’t be given to a member limited to some teams, because every sponsor and deal belongs to the whole club. Remove the team limit first.',
  say: {
    noPlace: 'Sponsorships isn’t open to you. The club’s owner can give you access.',
    invoiceLocked: 'The owner, admins and the treasurer change the invoice details.',
    notFound: 'That isn’t here any more. The page has been refreshed.',
    failed: 'That didn’t go through. Try again.',
    logoGone: 'That logo has been replaced since this window opened. Close it, open the sponsor again and upload your logo.',
  },
} as const;

export { money as sponsorshipMoney };
