/**
 * THE CLUB'S SPONSORSHIP DEALS — every word Part 2 shows (Board Ready Stage 6). Round 1 tabs 3 (Offering a deal + the
 * email), 4 (the business's page) and 5 (Deals and one deal); round 2 tab 1 (the pay block, card-off here: owner call (b));
 * the four Part 2 owner calls (2026-11-22). Drawn lines are VERBATIM; lines the drawings did not draw are marked DRAFT for
 * the /marketing pass. One spelling: "e-transfer" in a sentence, "E-transfer" at the start of a label (round 2 ask 6). Never
 * "donation", "gift", "tax receipt", nor "advertising" for a banner or web placement. Pure and client-safe.
 */
import { money } from './online-payment-words';
import { PAY_STATE_WORDS as STATE } from './pay-state-words';
import { formatRecordDay, formatStoredDate } from './timezone';
import { joinWithAnd, possessive } from './utils';
import type { DealBand, EmailBar, OfferReason } from './club-sponsorship-deals';
import { kindsOf, type SponsorPlaceKind } from './club-sponsorships';

// A record day (sent, opened, paid, refunded, voided, every history line) carries the year only when it is not this year
// (W3, formatRecordDay; Stage 5 follow-up call 5). A deadline is not a record day (formatRecordDay's own note): a due day
// stays "Mar 3". The sponsor's page, the invoice and the emails keep `dayYear`: papers a business files.
const day = (d: string) => formatRecordDay(d);
const deadline = (d: string) => formatStoredDate(d, { withYear: false });
const dayYear = (d: string) => formatStoredDate(d, { withYear: true });

/** "13% for an Ontario address" — the rate sentence follows the business's province (plan §5 hint ruling). */
const PROVINCE_NAMES: Record<string, string> = {
  AB: 'an Alberta', BC: 'a British Columbia', MB: 'a Manitoba', NB: 'a New Brunswick', NL: 'a Newfoundland and Labrador',
  NS: 'a Nova Scotia', NT: 'a Northwest Territories', NU: 'a Nunavut', ON: 'an Ontario', PE: 'a Prince Edward Island',
  QC: 'a Québec', SK: 'a Saskatchewan', YT: 'a Yukon',
};

/** A place's kind as a noun, after "which" or "another". */
const PLACE_NOUN = { division: 'division', team: 'team', tournament: 'tournament', event: 'event' } as const satisfies Record<Exclude<SponsorPlaceKind, 'club'>, string>;

/** What a package comes with, in its order: "the home page, a division and a tournament"; two of a kind "2 divisions". DRAFT. */
function comesWith(kinds: readonly SponsorPlaceKind[]): string {
  const one = { club: 'the home page', division: 'a division', team: 'a team', tournament: 'a tournament', event: 'an event' } as const;
  const counts = new Map<SponsorPlaceKind, number>();
  for (const k of kinds) counts.set(k, (counts.get(k) ?? 0) + 1);
  return joinWithAnd([...counts].map(([k, n]) => (n === 1 || k === 'club' ? one[k] : `${n} ${PLACE_NOUN[k]}s`)));
}

export const DEAL_WORDS = {
  // ── Deals (round 1 tab 5) ──
  list: {
    offer: 'Offer a deal',
    search: 'Search businesses',
    colBusiness: 'Business',
    colPackage: 'Package',
    colShowsOn: 'Shows on',
    colAmount: 'Amount',
    colItems: 'Items done',
    band: {
      offered: 'Offered', form_received: 'Form received', invoiced: 'Invoiced', paid: 'Paid', delivered: 'Delivered',
      withdrawn: 'Withdrawn',
    } satisfies Record<DealBand, string>,
    figDeals: 'Deals',
    figPaid: 'Paid',
    figInvoiced: 'Invoiced, not paid',
    figWaiting: 'Waiting on the business',
    dealsCount: (n: number) => `${n} ${n === 1 ? 'deal' : 'deals'}`,
    foot: 'Amounts are before GST/HST. “Items done” counts the package’s items ticked on the deal. The Delivered group starts folded.',
    itemsDone: (done: number, of: number) => `${done} of ${of}`,
    itemsDonePhone: (done: number, of: number) => `${done} of ${of} done`,
    // Each row's grey line under the business (round 1 tab 5).
    sentNotOpened: (sent: string) => `Sent ${day(sent)} · not opened`,
    sentOpened: (sent: string, opened: string) => `Sent ${day(sent)} · opened ${day(opened)}`,
    linkOnly: (made: string) => `Link made ${day(made)}, not emailed`, // call (c) drawing
    linkOnlyOpened: (made: string, opened: string) => `Link made ${day(made)} · opened ${day(opened)}`, // DRAFT
    cardNotFinished: (at: string) => `${day(at)} · card payment not finished`,
    // dot-join-ok: a quiet caption of two items (the invoice and its due day), as drawn in round 1; only its day helper changed.
    invoiceDue: (number: string, due: string) => `${number} · due ${deadline(due)}`,
    paidOn: (on: string, how: string) => `Paid ${day(on)} · ${how}`,
    withdrawnOn: (on: string) => `Withdrawn ${day(on)}`, // DRAFT
    empty: 'No deals for this year yet. Offer one to a business you’ve dealt with.', // /marketing 2026-11-22
    noMatch: 'No deal matches that search.', // DRAFT
    theClub: 'Your home page', // where a club-wide deal shows (was "The club", which a reader had to decode)
    /** The same, inside a sentence ("The logo comes down from your home page and U11 division"). */
    theClubInLine: 'your home page',
    /** A place whose name was never kept (shipped words, moved here from the Deals tab's reads). */
    placeUnnamed: { division: 'A division', team: 'A team', tournament: 'A tournament', event: 'An event' } satisfies Record<Exclude<SponsorPlaceKind, 'club'>, string>,
    phoneBarSub: (year: string) => `Deals · ${year}`,
  },

  // ── Offer a deal (round 1 tab 3; call (c) "Make the link only"; call (d) refusals) ──
  offer: {
    eyebrow: 'Deals',
    title: 'Offer a deal',
    business: 'Business',
    businessHint: (contact: string | null, email: string | null) => [contact, email].filter(Boolean).join(' · '),
    newBusiness: (typed: string) => `New business “${typed}”`,
    newBusinessHint: 'A name and an email. They fill in the rest.',
    noDealsYet: 'no deals yet',
    pastDeal: (year: string, pkg: string, state: string) => `${year} · ${pkg}, ${state}`,
    email: 'Email',
    emailHint: 'Where the offer and the invoice go.', // DRAFT (a business with no email on file)
    pkg: 'Package',
    left: (n: number) => `${n} left`,
    fullReason: 'Full: every place is paid, invoiced or offered.', // DRAFT (tab 2: "listed but can’t be picked, with its reason")
    showsOn: 'Shows on',
    // A club-wide package has nothing to pick: it always shows on the home page (`list.theClub`).
    showsOnClubHint: 'Set by the package.', // DRAFT
    taken: (name: string, state: string) => `Taken: ${name}${state ? `, ${state}` : ''}`,
    offeredTo: (name: string) => `Offered to ${name}`,
    takenHint: (names: string) => `${names} already ${names.includes(' and ') ? 'have' : 'has'} a sponsor.`,
    takenRule: 'A taken place can still be picked. It warns, and never blocks: some clubs sell two team sponsors.',
    // Several places (Sponsorship deals on several places, drawing tab 3, P2 A). Drawn lines VERBATIM; DRAFT for /marketing.
    placePick: (kind: Exclude<SponsorPlaceKind, 'club'>) => `Pick which ${PLACE_NOUN[kind]}`, // drawn: "Pick which team"
    alreadyOn: 'Already on this deal', // drawn (marker 8)
    removePlace: (place: string) => `Take ${place} off this deal`, // DRAFT (the ✕'s name for a screen reader)
    /** "Changed for this business. Gold comes with the home page, a division and a tournament." (drawn, marker 5) */
    changedFor: (pkg: string, kinds: readonly SponsorPlaceKind[]) => `Changed for this business. ${pkg} comes with ${comesWith(kinds)}.`,
    amount: 'Amount',
    amountHint: 'The package price. Change it for this business.',
    showsUntil: 'Shows until',
    chargeTax: 'Charge HST',
    chargeTaxKind: (kind: 'GST' | 'HST') => `Charge ${kind}`,
    // The /accounting hint, ruled 2026-11-22 (plan §5): the rate sentence follows the province; static.
    taxHint: (rate: number, province: string | null) =>
      `${rate}% for ${province && PROVINCE_NAMES[province] ? `${PROVINCE_NAMES[province]} address` : 'the business’s address'}, added to the amount. A sponsorship that shows a name or logo is usually not charged tax. Turn this on only if your accountant says this deal is taxable.`,
    // DRAFT: the province isn't known until the business sends its address (a new business has none on file).
    taxHintNoAddress: 'The rate comes from the business’s address, added to the amount. A sponsorship that shows a name or logo is usually not charged tax. Turn this on only if your accountant says this deal is taxable.',
    taxHintPhone: (rate: number | null) => (rate == null ? 'Added to the amount' : `${rate}%, added to the amount`),
    theEmail: 'The email',
    reason: 'Why you can email them',
    reasonHint: 'Kept with the offer, with today’s date.',
    reasons: {
      paid_recently: 'They paid us in the last 2 years',
      asked_recently: 'They asked us about sponsoring (in the last 6 months)',
      gave_address: 'They gave us this address',
      published_address: 'They publish this address for business',
    } satisfies Record<OfferReason, string>,
    reasonPick: 'Pick a reason', // DRAFT
    // Owner call (e) + the drawing's tab 4 (approved 2026-11-23, 3A): the two reasons that run out ask When?.
    when: 'When?',
    whenHint: (reason: 'paid_recently' | 'asked_recently') =>
      reason === 'asked_recently' ? 'The day they asked. Kept with the offer.' : 'The day they last paid. Kept with the offer.', // DRAFT
    whenOld: (reason: OfferReason) =>
      `That’s more than ${reason === 'paid_recently' ? 'two years' : 'six months'} ago, so this reason no longer applies. Give them the link in person instead.`, // DRAFT
    errWhen: 'Pick the day.', // DRAFT
    errWhenFuture: 'Pick a day that has already come.', // DRAFT
    // The drawing's tab 3: a business that unsubscribed or was marked Do not offer again. DRAFT.
    barredEmail: 'If they asked you about sponsoring again, make the link and give it to them yourself.',
    rule: 'Send this only to a business that has paid you in the last two years, asked you about sponsoring in the last six months, gave you this address, or published it for business use and a sponsorship is relevant to what they do. Don’t send it to a business you have never dealt with. If you have spoken to them, give them the link in person instead.',
    note: 'A note from you',
    noteHint: 'Optional. It opens the email. Everything else is written for you.',
    cancel: 'Cancel',
    send: 'Send the offer',
    sending: 'Sending…',
    linkOnly: 'Make the link only', // call (c)
    making: 'Making…',
    needsAddress: 'Add your mailing address in Setup first',
    // /legal 2026-11-22 (Part 2 re-check, finding 1): the email must name a way to reach the club (SOR/2012-36). DRAFT.
    needsContact: 'Add a contact email in Setup first',
    // Call (d), drafted for /marketing (plan §5 Stage 6, ruled 2026-11-22).
    barUnsubscribed: (on: string) => `Unsubscribed from your sponsorship emails on ${dayYear(on)}. We won’t email them again.`,
    barFamily: (club: string) => `This address has asked ${club} not to email it. Give them the link in person instead.`,
    barDoNotOffer: (on: string) => `You marked them Do not offer again on ${dayYear(on)}.`,
    // Ruling 59 (Board Ready 5 P5, drawn): the address asked FieldLogicHQ for no more email, every club.
    barEverywhere: 'FieldLogicHQ can’t email this address. You can still make the link and give it to them yourself.',
    noSecret: 'Links can’t be made right now. Try again later.', // /marketing 2026-11-22
    errBusiness: 'Pick a business, or type a new one.',
    errNewName: 'A business name is up to 80 characters.',
    errEmail: 'Enter the business’s email, like frank@harbourdental.ca.',
    errNoStanding: 'No payment from them counts right now (refunded, disputed, or their bank is asking about it). Pick another reason.', // DRAFT
    errPkg: 'Pick a package.',
    errTarget: 'Pick where it shows.',
    errAmount: 'Enter an amount, like 1,000.00.',
    errLastDay: 'Pick a last day, or leave it empty.',
    errReason: 'Pick why you can email them.',
    errNote: 'A note is up to 1,000 characters.',
    errArchived: 'That package is archived. Bring it back on Packages first.', // DRAFT
    // /legal 2026-11-22 (finding 4): one sentence per bar, and no door to a button that isn't built yet. DRAFT.
    errBarred: 'This business can’t be emailed an offer.',
    errBarredStop: 'You marked this business Do not offer again, so nothing is emailed.',
    errEmailFailed: 'The email didn’t go out, so nothing was offered. Try again.', // DRAFT
    madeLink: 'The link is made. Nothing was emailed.', // call (c) drawing
    sent: (email: string) => `Offer sent to ${email}.`, // DRAFT
  },

  // ── Offer again (Part 4a drawing, Nov 25 2026, rulings 1A–12A; round 1 tab 9). Drawn lines VERBATIM; DRAFT for /marketing. ──
  again: {
    calloutTitle: (n: number, lastYear: string) => n > 0
      ? `${n} ${n === 1 ? 'business' : 'businesses'} sponsored you in ${lastYear}`
      : `Businesses from ${lastYear} can be offered again`, // the zero case: /marketing 2026-11-25
    calloutSub: 'Offer them this year’s packages in one go.',
    calloutLeft: (n: number) => `${n} of last year’s deals ${n === 1 ? 'is' : 'are'} left to offer.`,
    button: 'Offer again…',
    emptyYear: (year: string) => `No deals in ${year} yet. Offer a deal, or offer again to last year’s sponsors.`,
    eyebrow: (year: string) => `Deals · ${year}`,
    title: (lastYear: string) => `Offer again to ${possessive(lastYear)} sponsors`,
    phoneTitle: 'Offer again',
    phoneSub: (lastYear: string) => `To ${possessive(lastYear)} sponsors`,
    groupReady: (n: number) => `Ready · ${n}`,
    groupWaiting: (n: number) => `Waiting · ${n}`,
    groupBlocked: (n: number) => `Can’t be emailed · ${n}`,
    moreReady: (n: number) => `${n} more ready`,
    moreWaiting: (n: number) => `${n} more waiting`,
    more: (n: number) => `${n} more`,
    show: 'Show',
    lastPrice: (amount: number) => `last year ${money(amount)}`,
    lastTeam: (name: string) => `last year ${name}`,
    paidOn: (on: string) => `Paid us on ${dayYear(on)}`,
    showsOn: 'Shows on',
    showsUntil: 'Shows until',
    lastDayPassed: (on: string) => `The package’s last day, ${dayYear(on)}, has passed.`,
    lastYearPlace: (name: string) => `Last year: ${name}`,
    pickTeam: 'Choose a team',
    pickDivision: (name: string) => `Pick a ${name} division`,
    pickTournament: 'Pick a tournament',
    pickEvent: 'Pick an event', // DRAFT (Stage 5D)
    pickAnyDivision: 'Pick a division', // last year's deal wasn't on a division (its package changed kind)
    waitPlace: 'There’s no division to show it on yet. Offer it once there is one.',
    otherTeams: 'Other teams',
    teamGroup: (division: string, season: string) => `${division} · ${season}`,
    divisionChoice: (name: string, season: string) => `${name} ${season}`,
    divisionPlace: (name: string, season: string) => `${name}, ${season}`,
    // Waiting (asks 3, 5, 6): the row can't be ticked.
    waitTeams: (season: string | null) => `${season ? possessive(season) : 'This year’s'} teams aren’t made yet. Offer it once they are.`,
    waitDivision: (season: string | null, name: string) => season
      ? `${season} has no ${name} division yet. Offer it once it has one.`
      : `No new season has a ${name} division yet. Offer it once one does.`,
    waitTournament: 'Set up this year’s tournament first. Offer it once it’s made.',
    waitEvent: 'Add the event first. Offer it once it’s made.', // DRAFT (Stage 5D)
    waitFull: 'This package is full. Offer it once a place frees up.',
    // Can't be emailed (asks 7, 8; ruling 14). The bars reuse the Offer window's words (offer.bar*).
    neverPaid: (lastYear: string) => `Offered in ${lastYear}. There’s no payment on record that counts, so there’s no reason on record to email them. To give them a link in person, use Offer a deal.`,
    lapsed: (on: string) => `Last paid us on ${dayYear(on)}, more than two years ago, so there’s no reason on record to email them. To give them a link in person, use Offer a deal.`,
    archived: (pkg: string) => `The ${pkg} package is archived. Offer them another one.`,
    noEmail: 'There’s no email address on file for them. To give them a link in person, use Offer a deal.',
    noStandingPayment: 'Their payment is disputed or being refunded, or their bank is asking about it, so there’s no reason on record to email them. To give them a link in person, use Offer a deal.',
    sends: (n: number) => `Sends ${n} ${n === 1 ? 'email' : 'emails'}`,
    send: (n: number) => `Send ${n} ${n === 1 ? 'offer' : 'offers'}`,
    sending: 'Sending…',
    progress: (sent: number, of: number) => `Sent ${sent} of ${of} so far. Keep this page open until it finishes.`,
    cancel: 'Cancel',
    // After the press (ask 10): each row stands alone.
    sentAll: (n: number) => `Sent ${n} ${n === 1 ? 'offer' : 'offers'}.`,
    // A press with something to say beyond "sent": what wasn't offered (owner 2026-11-25) and what couldn't be confirmed.
    sentSome: (sent: number, of: number, failed: { name: string; why: string }[], unconfirmed: string[] = []) => {
      const said = [sent ? `Sent ${sent} of ${of} offers.` : unconfirmed.length ? 'No offers are confirmed sent.' : 'No offers were sent.'];
      if (failed.length === 1) said.push(`${failed[0].name} wasn’t offered: ${failed[0].why}. Nothing was made for them.`);
      else if (failed.length > 1) {
        // One reason for all of them is said once.
        const shared = failed.every(f => f.why === failed[0].why) ? `: ${failed[0].why}` : '';
        said.push(`${failed.length} weren’t offered (${joinWithAnd(failed.map(f => f.name))})${shared}. Nothing was made for them.`);
      }
      if (unconfirmed.length === 1) said.push(`We couldn’t confirm ${possessive(unconfirmed[0])} email went. Their deal was made, so open it to send the link again.`); // DRAFT
      else if (unconfirmed.length > 1) said.push(`We couldn’t confirm the emails to ${joinWithAnd(unconfirmed)} went. Their deals were made, so open each to send the link again.`); // DRAFT
      return said.join(' ');
    },
    failEmail: 'the email didn’t go',
    failFull: 'the package is full',
    failChanged: 'that offer can’t be made right now', // the row changed between the window opening and the press
    failError: 'something went wrong on our side',
    failPastDay: 'the “Shows until” day has passed',
    stopped: (sent: number) => `The send stopped partway. ${sent ? `${sent} ${sent === 1 ? 'offer is' : 'offers are'} confirmed sent, and more may have gone` : 'No offers are confirmed sent, but some may have gone'}. Wait a minute, then open Offer again to see who is left.`,
    busy: 'Another send may still be running. Wait a minute, then try again.',
    // One old deal (ask 12): the ordinary Offer window, filled in.
    oneButton: 'Offer again…',
    theirLastPayment: (on: string) => `Their last payment: ${dayYear(on)}.`,
    errPaidLater: (on: string) => `The last payment on record is ${dayYear(on)}.`, // /legal 2026-11-25 must-fix 5
  },

  // ── One deal (round 1 tab 5; Part 2 holds what Part 3 builds: Record a payment, the invoice PDF) ──
  deal: {
    back: 'Deals',
    edit: 'Change this deal', // DRAFT
    cardDeal: 'The deal',
    package: 'Package',
    showsOn: 'Shows on',
    showsOnSub: {
      club: (until: string | null) => `Your home page${until ? `, until ${dayYear(until)}` : ''}`,
      division: (until: string | null) => `Its schedule and standings pages${until ? `, until ${dayYear(until)}` : ''}`,
      team: (until: string | null) => `Your About page${until ? `, until ${dayYear(until)}` : ''}`,
      tournament: (until: string | null) => `The tournament’s page${until ? `, until ${dayYear(until)}` : ''}`, // §7a ruling 9
      event: (until: string | null) => `The event’s page${until ? `, until ${dayYear(until)}` : ''}`, // DRAFT (Stage 5D)
    } satisfies Record<SponsorPlaceKind, (until: string | null) => string>,
    // A deal of several places, one deleted (drawing tab 6, P4 A): under its field in Change this deal and on the deal page
    // (replaces "The division or team it was for has been removed", which tested a column a delete never empties). DRAFT.
    // `canTakeOff` false on a ONE-place deal, which can't take its only place off (owner 2026-12-04: it pauses too): "Deleted.
    // Pick another tournament." DRAFT.
    placeGone: (kind: Exclude<SponsorPlaceKind, 'club'>, canTakeOff = true, staffOnly = false) =>
      staffOnly
        // An event switched to "Club staff only" has no page for the logo (owner 2026-12-05): paused like a deleted one. DRAFT.
        ? `Shown to club staff only. Show it to everyone, or ${canTakeOff ? 'take it off this deal' : 'pick another event'}.`
        : `Deleted. ${canTakeOff ? 'Take it off this deal, or pick' : 'Pick'} another ${PLACE_NOUN[kind]}.`,
    /** P4 A (drawing tab 6, owner 2026-12-04): the deal page's callout while an open offer holds a deleted place. DRAFT. */
    pausedTitle: (gone: string, many: boolean, why: 'deleted' | 'staffOnly' | 'both' = 'deleted') =>
      why === 'staffOnly' ? `${gone} ${many ? 'are' : 'is'} shown to club staff only.`
        : why === 'both' ? `${gone} can’t be shown.` : `${gone} ${many ? 'were' : 'was'} deleted.`,
    /** `orShow`: a staff-only event is also lifted by showing it to everyone (owner 2026-12-05). DRAFT. */
    pausedText: (business: string, until: string, orShow = false) =>
      `${possessive(business)} link is paused until you ${until}${orShow ? ', or show the event to everyone' : ''}.`,
    /** What lifts the pause: a one-place deal picks another; several take the gone ones off; every place gone changes them. */
    pausedUntil: {
      pick: (kind: Exclude<SponsorPlaceKind, 'club'>) => `pick another ${PLACE_NOUN[kind]}`,
      takeIt: 'take it off this deal', takeThem: 'take them off this deal', change: 'change its places',
    },
    amount: 'Amount',
    chargeTax: 'Charge HST',
    taxYes: (kind: string, rate: number) => `Yes, ${rate}%${kind === 'GST' ? ' GST' : ''}`,
    taxNo: 'No',
    taxLater: 'Changing it now sends a revised invoice',
    invoice: 'Invoice',
    figInvoiced: 'Invoiced',
    figInclTax: (kind: string, tax: number) => `incl. ${kind} ${money(tax)}`,
    figPaid: 'Paid',
    figOwing: STATE.stillOwing,
    figDue: (due: string) => `due ${deadline(due)}`,
    cardDelivery: 'Delivery',
    delivered: (done: number, of: number) => `${done} of ${of} delivered`,
    logoLine: 'Your logo on our website',
    logoHintUp: (where: string) => `Goes up on ${where} by itself when the deal is paid. Tick it to put it up now.`,
    logoWhere: {
      club: 'your home page', division: 'the division’s pages', team: 'your About page', tournament: 'the tournament’s page', event: 'the event’s page',
    } satisfies Record<SponsorPlaceKind, string>,
    /** Two or more of one kind on a deal ("the divisions’ pages"). DRAFT. */
    logoWhereMany: {
      club: 'your home page', division: 'the divisions’ pages', team: 'your About page', tournament: 'the tournaments’ pages', event: 'the events’ pages',
    } satisfies Record<SponsorPlaceKind, string>,
    tickedBy: (name: string) => `Ticked by ${name}`,
    checklistClosed: 'The checklist opens once the deal is invoiced.', // DRAFT
    cardBusiness: 'The business',
    fromLink: (on: string) => `From their link, ${day(on)}`,
    notYet: 'They haven’t sent their details yet.', // DRAFT
    showsAs: 'Shows as',
    contact: 'Contact',
    invoiceTo: 'Invoice to',
    website: 'Website',
    answers: 'Their answers',
    notAnswered: 'Not answered',
    history: 'History',
    show: 'Show',
    hide: 'Hide',
    hOffered: (on: string, by: string) => `offered ${day(on)} by ${by}`,
    // The reason's own day, for the two that run out (the drawing's "(asked us Sep 2, 2026)"). DRAFT.
    hReasonOn: (reason: 'paid_recently' | 'asked_recently', on: string) => `(${reason === 'asked_recently' ? 'asked us' : 'paid us'} ${dayYear(on)})`,
    hRelinked: (on: string) => `new link made ${day(on)}, not emailed`, // DRAFT
    hLinkMade: (on: string, by: string) => `link made ${day(on)} by ${by}`, // DRAFT
    hOpened: (on: string) => `opened ${day(on)}`,
    hForm: (on: string) => `details and logo ${day(on)}`,
    hInvoice: (on: string) => `invoice issued ${day(on)}`, // the invoice shown on the link only (its email didn't go)
    hInvoiceEmailed: (on: string) => `invoice emailed ${day(on)}`, // round 1 tab 5's history, verbatim
    hRevised: (on: string) => `revised ${day(on)}`, // DRAFT
    hPaid: (on: string) => `paid in full ${day(on)}`, // DRAFT
    hWithdrawn: (on: string, by: string) => `withdrawn ${day(on)} by ${by}`, // DRAFT
    copy: 'Copy the link',
    copied: 'Copied',
    again: 'Send the link again (the old link stops working)',
    againShort: 'Send the link again',
    newLink: 'Make a new link (the old link stops working)', // call (c) drawing, for a link made only
    emailOffer: 'Email the offer', // call (c) drawing
    doNotOffer: 'Do not offer again',
    withdraw: 'Withdraw this deal',
    withdrawVoids: (number: string) => `Withdraw this deal (voids invoice ${number}, with your reason)`,
    withdrawAsk: (name: string) => `Withdraw ${possessive(name)} deal?`, // DRAFT
    withdrawBody: 'Their link stops showing the offer and the place is freed. Give the reason; it’s kept with the deal.', // DRAFT
    withdrawReason: 'Reason',
    withdrawButton: 'Withdraw',
    doNotOfferAsk: (email: string) => `Never offer ${email} a sponsorship again?`, // DRAFT
    doNotOfferBody: 'For a business that asked you to stop, by reply or by phone. Nobody at the club can undo it. Invoices and receipts for a deal they’ve agreed to still go.', // /marketing 2026-11-22
    doNotOfferButton: 'Do not offer again',
    stopped: (on: string) => `Not offered again since ${dayYear(on)}`, // DRAFT
    againAsk: 'Send the link again?', // DRAFT
    againBody: 'A new link goes to the business by email. The old link stops working.', // DRAFT
    againButton: 'Send the link again',
    newLinkAsk: 'Make a new link?', // DRAFT
    newLinkBody: 'The old link stops working. Nothing is emailed.', // DRAFT
    newLinkButton: 'Make a new link', // DRAFT
    // A deal that was emailed, where the press would email nothing (invoiced or paid, a reason run out, no address, a stop):
    // the button and confirm read Make a new link (B-2, owner 2026-11-25).
    newLinkCopyBody: 'The old link stops working. Nothing is emailed, so copy the new link and give it to them.', // DRAFT
    // The notice at the top of the deal (PageNotice, good): /design's open point placed it there. DRAFT.
    // "Make a new link" opens the same window as Make the link only (owner 2026-11-23), copying the new link in the click.
    newLinkCopiedTitle: 'The new link is copied',
    newLinkCopied: (name: string) => `The old link no longer works. Paste the new one into a text or email to ${name}. Nothing was emailed.`,
    newLinkMadeTitle: 'The new link is made',
    newLinkMadeNotCopied: 'The old link no longer works. Your browser didn’t let us copy the new one. Press Copy the link, then give it to them in person. Nothing was emailed.',
    sentNewLink: (email: string) => `The new link is made and emailed to ${email}.`,
    // "Make the link only" copies the link in the same click (owner 2026-11-23); the deal it opens says so in a WINDOW the
    // club closes (owner 2026-11-23: a notice that fades went unseen). A browser that refused the copy gets the second pair,
    // and Copy the link is the window's button. DRAFT.
    linkCopiedTitle: 'The link is copied',
    linkCopied: (name: string) => `Paste it into a text or email to ${name}. Nothing was emailed.`,
    linkMadeTitle: 'The link is made',
    linkMadeNotCopied: 'Your browser didn’t let us copy it. Press Copy the link, then give it to them in person. Nothing was emailed.',
    linkWindowClose: 'Close',
    ranOut: 'The new link is made. Their reason to be emailed has run out, so nothing was emailed. Give it to them in person.',
    notEmailedNewLink: 'The new link is made. It couldn’t be emailed, so give it to them in person.',
    // An invoiced or paid deal: nothing was attempted (B-2, owner 2026-11-25).
    notDueNewLink: 'The new link is made. Nothing was emailed, so give it to them in person.', // DRAFT
    // Email the offer, on a deal made as a link only (the drawing's tab 2 record action). DRAFT.
    emailTitle: 'Email the offer',
    emailSent: (email: string) => `Offer emailed to ${email}.`,
    errEmailFailedKept: 'The email didn’t go out. The deal and its link are kept. Try again.',
    errAlreadyEmailed: 'This offer was already emailed. Use Send the link again.',
    errEmailClosed: 'This deal is past its offer, so there’s nothing to email.',
    errLapsed: 'This offer no longer holds a place. Offer a new deal instead.', // DRAFT
    unconfirmedTitle: 'We couldn’t confirm the email went', // DRAFT
    unconfirmed: (business: string) => `The deal and its link are made, and the email may have gone to ${business}. If they didn’t get it, use Send the link again.`, // DRAFT
    errReason: 'Give a reason.', // DRAFT
    errPaid: 'A paid deal can’t be withdrawn.', // DRAFT
    // Part 3a: an invoiced deal's amount or tax changes as a revised invoice, while no payment stands on it. DRAFT.
    errPaidChange: 'A payment is recorded on this invoice, so its amount and tax can’t change. Void the payment first.',
    errPaidWithdraw: 'A payment is recorded on this deal. Void the payment first, then withdraw it.',
    revisedTitle: 'The revised invoice is emailed',
    revisedNotSentTitle: 'The invoice is revised',
    revisedSent: (email: string) => `The revised invoice is emailed to ${email}.`,
    revisedNotSent: 'The invoice is revised. It couldn’t be emailed, so it shows on their link.',
    // Mark a payment received (round 1 tab 7). One invoice, one amount, as a tournament team's record: the per-fee words
    // every program's hand payment shares (Stage 5 follow-up call 5, /marketing 2026-12-16).
    record: 'Mark received',
    recordTitle: 'Mark a payment received',
    recordEyebrow: (business: string, number: string) => `${business} · ${number}`,
    recordAmount: 'Amount',
    recordOwing: (owing: number) => `Still owing ${money(owing)}`,
    recordDate: 'Date received',
    recordHow: 'How',
    recordRef: 'Reference',
    recordRefHint: 'Cheque or e-transfer number',
    recordNote: 'Note',
    recordFoot: 'Posts to the General ledger',
    recordButton: 'Mark received',
    recording: 'Recording…', // DRAFT
    voiding: 'Voiding…', // DRAFT
    errRecordAmount: (owing: number) => `Enter an amount up to ${money(owing)}.`, // DRAFT
    errRecordDate: 'Pick the day it arrived, no later than today.', // DRAFT
    errRecordHow: 'Choose how it was paid.',
    errNotOwing: 'Nothing is owing on this invoice now. The page has been refreshed.', // DRAFT
    // The club's books refuse a line dated in a closed fiscal year (mig 318). DRAFT.
    errYearClosed: 'That day is in a closed fiscal year. Pick a day in the open fiscal year.',
    errYearClosedVoid: 'This payment is in a closed fiscal year, so it can’t be voided here.',
    errAlreadyVoid: 'This payment is already voided. The page has been refreshed.',
    // The payments under the money band (undrawn: a part payment and a void need them; /design looks). DRAFT.
    payments: 'Payments',
    paymentLine: (on: string, how: string, amount: number) => `${day(on)} · ${how} · ${money(amount)}`,
    paymentVoided: (on: string, by: string, reason: string) => `Voided ${day(on)} by ${by}: ${reason}`,
    voidPayment: 'Void',
    voidAsk: (amount: number) => `Void the ${money(amount)} payment?`, // DRAFT
    voidBody: 'Its lines in the General ledger are marked void with your reason, and the amount is owing again.', // DRAFT
    voidReason: 'Reason',
    voidButton: 'Void payment',
    voidFailed: 'The payment couldn’t be voided.', // DRAFT
    invoicePdf: (number: string) => `${number} ↗`, // round 1 tab 5's "2027-014 ↗": opens the PDF
    receiptSent: (email: string) => `Paid in full. The receipt is emailed to ${email}.`, // DRAFT
    receiptNotSent: 'Paid in full. The receipt couldn’t be emailed, so it shows on their link.', // DRAFT
    recorded: 'Payment recorded.', // DRAFT
    // Owner 2026-11-23: the rate is the address's province, and a business on an untaxed deal may leave it blank. DRAFT.
    taxNeedsAddress: 'The business didn’t give an address, and the GST/HST rate comes from it. To charge tax, withdraw this deal and offer it again with tax on.',
    errLinkChanged: 'Someone just made a new link for this deal. Reload the page to see it.', // DRAFT
  },

  // ── The state callouts (round 1 tab 5's table, verbatim; ask 4) ──
  callout: {
    offeredOpened: (business: string, opened: string) => `Waiting for ${business}. They opened the link ${day(opened)}.`,
    offeredNotOpened: (business: string) => `Waiting for ${business}. They haven’t opened the link yet.`,
    linkOnly: 'The link was made, not emailed. Copy it and give it to them in person.', // call (c) drawing, approved 1A (DRAFT)
    waitingFor: (business: string) => `Waiting for ${business}`,
    formReceived: (business: string) => `${business} sent their details and started to pay by card, but didn’t finish.`,
    lapsed: 'This offer is from an earlier year and no longer holds a place, so its link takes no answers. Withdraw it, then offer a new deal.', // DRAFT
    invoicedTitle: 'Waiting for payment',
    // Round 1 tab 5, verbatim: "was emailed Mar 3". "issued" stays for an invoice whose email didn't go (it shows on the link).
    invoiced: (number: string, total: number, issued: string, due: string, emailed: boolean) =>
      `Invoice ${number} for ${money(total)} was ${emailed ? 'emailed' : 'issued'} ${day(issued)} and is due ${deadline(due)}. Mark it received when the cheque or e-transfer arrives.`,
    invoicedPhone: (number: string, total: number, due: string) => `Invoice ${number}, ${money(total)}, due ${deadline(due)}.`,
    overdue: (due: string) => `Overdue since ${deadline(due)}.`,
    paid: (on: string, done: number, of: number) => `Paid ${day(on)}. ${done} of ${of} delivered. Tick each one as it happens.`,
    delivered: 'Paid and delivered. Nothing left to do.',
    withdrawn: (on: string, by: string, reason: string) => `Withdrawn ${day(on)} by ${by}: ${reason}`, // DRAFT
  },

  // ── The offer email (round 1 tab 3; /legal §1; round 2 ask 8: the club's address alone) ──
  email: {
    subject: (club: string, pkg: string) => `Sponsorship with ${club}: ${pkg}`,
    title: (pkg: string, place: string | null) => (place ? `${pkg}, ${place}` : pkg),
    price: (amount: number, tax: 'GST' | 'HST' | 'GST/HST' | null, until: string | null) =>
      `${money(amount)}${tax ? ` plus ${tax}` : ''}${until ? `, until ${dayYear(until)}` : ''}`,
    includes: (items: string[]) => (items.length ? `It includes ${joinWithAnd(items.map(lowerFirst))}.` : ''),
    linkLine: 'The link below has the full package. You can give us your details and logo there, and say how you’ll pay.',
    button: 'See the package',
    // The club's contact is always named (/legal finding 1): sending waits for one.
    questions: (contact: string | null, contactEmail: string) =>
      contact ? `Questions? Reply to this email, or write to ${contact} at ${contactEmail}.` : `Questions? Reply to this email, or write to ${contactEmail}.`,
    because: {
      paid_recently: (club: string) => `You get this because you sponsored or paid ${club} in the last two years.`,
      asked_recently: (club: string) => `You get this because you asked ${club} about sponsoring.`,
      gave_address: (club: string) => `You get this because you gave ${club} this address.`,
      published_address: () => `You get this because your business publishes this address.`,
    } satisfies Record<OfferReason, (club: string) => string>,
    sentBy: (club: string, address: string) => `Sent by ${club}, ${address}.`,
    unsubscribe: (club: string) => `Don’t want sponsorship offers from ${club}?`,
    unsubscribeLink: 'Unsubscribe',
  },

  // ── The invoice and receipt emails (Part 3a; owner call (2): a link, no attachment). All DRAFT for /marketing. ──
  invoiceEmail: {
    subject: (number: string, club: string) => `Invoice ${number} from ${club}`,
    subjectRevised: (number: string, club: string) => `Revised invoice ${number} from ${club}`,
    subjectPaid: (number: string, club: string) => `Paid in full: invoice ${number} from ${club}`,
    greeting: (name: string) => `Hello ${name},`,
    issuedLine: (club: string, number: string, total: number, due: string) =>
      `Thank you for sponsoring ${club}. Your invoice ${number} is for ${money(total)} and is due ${dayYear(due)}.`,
    revisedLine: (number: string, total: number, due: string) =>
      `Invoice ${number} has been revised and replaces the earlier version. The new total is ${money(total)}, due ${dayYear(due)}.`,
    paidLine: (club: string, total: number, number: string, on: string) =>
      `${club} has received ${money(total)} for invoice ${number}, paid in full ${dayYear(on)}. Thank you for sponsoring ${club}.`,
    buttonInvoice: 'See your invoice',
    buttonReceipt: 'See your receipt',
  },

  // ── The business's page (round 1 tab 4; round 2 tab 1's card-off pay block, owner call (b)) ──
  page: {
    eyebrow: 'Sponsorship',
    offeredTo: (name: string) => `Offered to ${name}`,
    packageTitle: 'Your package', // DRAFT: the package card's band, like the form's sections below it (owner 2026-11-23)
    plusTax: (kind: 'GST' | 'HST') => `plus ${kind}`,
    until: (d: string) => `until ${dayYear(d)}`,
    pdf: (size: string) => `The full package (${size})`,
    about: 'About your business',
    name: 'Business name, as it should appear',
    nameHint: 'On our website and your invoice.',
    contactName: 'Contact name',
    phone: 'Phone',
    email: 'Email',
    emailHint: 'How the club reaches you about your invoice.',
    // Owner 2026-11-23: it isn't a mailing address (the invoice goes by email). It sets the tax when there is any, and
    // prints on the invoice; required only when the deal charges GST/HST.
    address: 'Business address',
    addressHintTaxed: 'Needed for the GST/HST on your invoice.', // DRAFT
    street: 'Street',
    city: 'Town or city',
    province: 'Province',
    postal: 'Postal code',
    website: 'Website',
    websiteHint: 'People who tap your logo go here.',
    logo: 'Your logo',
    logoHint: 'JPG, PNG or WebP, up to 2 MB. Don’t have it handy? Send it later from this page.',
    logoPermission: (club: string) => `You confirm you may use this logo, and you allow ${club} to show it and your business name as this package says.`,
    logoAdd: 'Add your logo', // DRAFT
    logoReplace: 'Replace',
    logoRemove: 'Remove', // DRAFT
    logoUploading: 'Uploading…', // DRAFT
    logoFailed: 'The logo didn’t upload. Try again, or send it later from this page.', // DRAFT
    logoRefused: 'Your logo must be a JPG, PNG or WebP up to 2 MB.', // DRAFT
    logoLater: 'Send your logo any time from this page.', // DRAFT (after sending, no logo yet)
    logoSent: 'Your logo is with the club.', // DRAFT
    howYoullPay: 'How you’ll pay',
    yourInvoice: 'Your invoice',
    taxLine: (kind: 'GST' | 'HST', rate: number) => `${kind} ${rate}%`,
    // Round 1 tab 4 "Until card payment is on" — the card-off pay block (owner call (b): no card button until Part 3).
    // Part 2 emails no invoice (Part 3 does): until then the page itself shows it, so the words say that (/ux 2026-11-23, owner: apply).
    // Round 1 tab 4, verbatim, now that Part 3a emails the invoice (/legal: the pay block, the Email hint and the help change together).
    cardOffLine: (club: string) => `${club} will email your invoice with how to pay by cheque or e-transfer. You won’t be charged on this page.`,
    // Owner call 4 at walk §562 (2026-11-23): a club with no mailing address or no contact for sponsors can't email the
    // invoice, so the page promises only what it does — the invoice appears here once the business sends.
    cardOffLineNoEmail: 'Once you send, your invoice appears on this page, with how to pay by cheque or e-transfer. You won’t be charged on this page.', // /marketing 2026-11-23
    // Owner 2026-11-23: the button sends the form; it pays nothing. How to pay comes with the invoice (the line under it).
    send: 'Send',
    sendChequeNote: 'Your invoice comes by email, with how to pay.', // round 2 tab 1, verbatim
    sendChequeNotePhone: 'Your invoice comes by email.',
    sendChequeNoteNoEmail: 'Your invoice appears on this page, with how to pay.', // owner call 4, walk §562; /marketing 2026-11-23
    sendChequeNoteNoEmailPhone: 'Your invoice appears on this page.', // /marketing 2026-11-23
    sending: 'Sending…', // DRAFT
    change: 'Change', // Stage 4 ruling 20: a business that comes back sees its answers and Change
    save: 'Save changes', // DRAFT
    saved: 'Saved.', // DRAFT
    privacy: (club: string) => `${possessive(club)} privacy policy`,
    footQuestions: 'Questions about this sponsorship or your information?',
    copy: 'Copy',
    copied: 'Copied',
    // After sending a cheque or e-transfer (round 1 tab 4, screen D).
    thanksTitle: (name: string) => `Thank you, ${name}`,
    thanksSub: (club: string) => `${club} has your details and logo.`,
    thanksSubNoLogo: (club: string) => `${club} has your details.`, // DRAFT
    // A deal refunded in full and ended (/ux 390, decision 3): the page's head and receipt title, in the refund email's own words
    // (`card.emailLeadWhole`). Never "voided", never the processor's name. /marketing + /legal 2026-11-24: never "in full" — a refund
    // never returns a fee the sponsor paid, and the receipt's own fee row would contradict it; that fee is said under the title instead.
    refundedTitle: 'Your sponsorship has ended',
    refundedSub: (club: string) => `${club} refunded your sponsorship payment, and the sponsorship has ended.`,
    refundedReceiptTitle: 'Sponsorship refunded',
    invoiceLine: (number: string, total: number) => `Invoice ${number} · ${money(total)}`,
    // An invoice that is owing AGAIN (owner 2026-11-27, all A; BOARD_READY_STAGE6_SPONSOR_OWING_PAGE_DRAWING; the lines
    // checked by /legal the same day): the amount is the heading and leaves the invoice's title, and the card shows the sum.
    owingTitle: (owing: number) => `${money(owing)} still owing`,
    owingSubRefund: (club: string, count: number) => `${club} shows this invoice as still owing after the ${count > 1 ? 'refunds' : 'refund'}.`,
    owingSubReversal: (club: string) => `${club} shows this invoice as still owing after the card payment was reversed. Questions? Contact ${club} before you pay.`,
    owingSubOther: (club: string) => `${club} shows this invoice as still owing. Questions? Contact ${club} before you pay.`,
    invoiceOnly: (number: string) => `Invoice ${number}`,
    owingTotal: 'Invoice total',
    // "Paid by cheque Nov 3, 2026"; a method with no name of its own says only "Paid".
    owingPaid: (method: string | null, on: string) => `Paid${method ? ` by ${method}` : ''} ${dayYear(on)}`,
    owingReversed: 'Card payment reversed by the card issuer',
    owingLeft: STATE.stillOwing,
    owingFeeRefund: (fee: number, taxed: boolean) => `Still owing includes the ${money(fee)} processing fee${taxed ? ' (tax included)' : ''} from your refunded card payment.`,
    owingFeeShown: (fee: number, taxed: boolean) => `Still owing includes the ${money(fee)} processing fee${taxed ? ' (tax included)' : ''} shown on this invoice.`,
    refundPolicyOf: (club: string) => `${possessive(club)} refund policy`,
    // The invoice card's facts, one per line: a label, then the day or address (owner, 2026-11-23; it was one long "Issued · due · also sent to" line).
    issuedLabel: 'Issued',
    dueLabel: 'Due',
    emailedToLabel: 'Emailed to', // only when the invoice really went to an address
    invoiceDay: (d: string) => dayYear(d),
    downloadInvoice: 'Download the invoice (PDF)', // round 1 tab 4, screen D
    downloadReceipt: 'Download your receipt (PDF)', // round 2 tab 1
    paidTitle: 'Paid, thank you', // the pay link's receipt card (round 2 tab 1)
    paidLine: (total: number, club: string) => `${money(total)} to ${club}`,
    paidOnLine: (on: string, number: string) => `Paid in full ${dayYear(on)} · invoice ${number}`, // DRAFT (a cheque has no card line)
    partPaid: (paid: number, owing: number) => `${money(paid)} received · ${money(owing)} still owing`, // DRAFT
    howToPay: 'How to pay',
    byEtransfer: (to: string) => `By e-transfer to ${to}`,
    byCheque: (payable: string, address: string | null) => `By cheque payable to ${payable}${address ? `, mailed to ${address}` : ''}`,
    quote: (number: string) => `Please quote invoice ${number}.`,
    // The page's "How to pay" list: a label, then what to do under it (owner, 2026-11-23). The email keeps the sentences above.
    payEtransfer: 'E-transfer',
    payCheque: 'Cheque',
    payChequePayable: (payable: string) => `Payable to ${payable}`,
    payChequeMailLabel: 'Mail to', // the address follows on its own lines (street / city and province / postal code)
    revisit: 'This page shows your invoice, and your receipt once you’ve paid, any time you open your link.',
    // A link that can't take a form (round 1 tab 4: "A withdrawn offer’s link says … with the contact").
    withdrawn: (club: string) => `This offer was withdrawn. Contact ${club}.`,
    // Owner call (f), 2026-11-22 (/legal's re-check): a link "Send the link again" replaced, while the offer is still open.
    replaced: (club: string) => `This link has been replaced. Look for the club’s newer email, or contact ${club}.`,
    // When the newer link was not emailed (B-2, owner 2026-11-25): there is no newer email to look for.
    replacedNoEmail: (club: string) => `This link has been replaced. Contact ${club}.`, // DRAFT
    ended: (club: string) => `This offer has ended. Contact ${club}.`, // DRAFT
    // P4 A (drawing tab 6): an open offer holding a deleted place pauses until the club changes the deal. DRAFT.
    paused: (club: string) => `${club} is changing this offer. Open this link again later, or contact ${club}.`,
    goneTitle: 'Sponsorship', // DRAFT
    notFound: 'This link no longer works. Ask the club for a new one.', // a forged or mangled token (D14, 2026-12-12)
    // The Stage 4 global error box's words are the family form's (FAMILY_FORM_WORDS); these are the fixed fields'.
    err: {
      name: 'Enter your business name as it should appear.',
      contactName: 'Enter a contact name.',
      email: 'Enter an email address, like frank@harbourdental.ca.',
      phone: 'A phone number is up to 40 characters.',
      website: 'A website starts with https://, like https://harbourdental.ca.',
      street: 'Enter the street address.',
      city: 'Enter the town or city.',
      province: 'Pick a province or territory.',
      postal: 'Enter the postal code.',
    },
    errClosed: 'This offer has changed. The page has been refreshed.', // DRAFT
    errPriceChanged: 'The price changed while you were filling this in. Check it, then send again.', // DRAFT
    errFailed: 'That didn’t go through. Try again.',
  },

  // ── Part 3b: paying by card, a payment's own window, and refunds to the card (round 2 tab 1; the card-refund drawing,
  //    RULED 2026-11-23, all seven as recommended). /marketing pass 2026-11-23; the card-refund timing is A8's sentence (W5, 2026-12-12). ──
  card: {
    // The business's page (round 2 tab 1's pay block): one button per way to pay, each with its total.
    sendCard: (total: number) => `Send and pay ${money(total)} by card`,
    sendCheque: 'Send and get my invoice', // owner 2026-11-24: no amount (it is the line above) and no "pay" (nothing is charged)
    feeNote: (fee: number, tax: number, kind: 'GST' | 'HST' | null) =>
      tax > 0 && kind ? `Includes a ${money(fee)} card processing fee and ${money(tax)} ${kind} on it.` : `Includes a ${money(fee)} card processing fee.`,
    // An invoice already issued: its link still lets them pay by card, at the invoice total (owner call (3)).
    payInvoice: (owing: number) => `Pay ${money(owing)} by card`,
    payInvoiceNote: 'Or pay by cheque or e-transfer, as below.',
    opening: 'Opening the secure payment page…',
    confirmingTitle: 'Confirming your payment…',
    // Its body is the pay block's (PAY_WORDS.confirmingBody, "…Don’t pay again."): /ux 390 decision 6, owner 2026-11-24.
    notFinishedTitle: 'Payment not finished',
    notFinishedBody: 'Nothing was charged. Pay again below, or choose a cheque or e-transfer.',
    // A card payment that was taken but could not be recorded on the deal (owner walk 2026-11-24: the page went back to the plain
    // form, as if nothing had been paid, and the business paid a second time). DRAFT until /marketing's pass.
    receivedTitle: 'We’ve received your payment',
    receivedBody: (club: string) => `Your card payment went through, but we couldn’t finish recording it. ${club} has been told and will confirm it with you. You don’t need to pay again.`,
    errReceived: 'Your card payment has already been received. You don’t need to pay again.',
    unrecordedTitle: 'Card payment not recorded',
    // The club's callout while one sits unrecorded (the money is in its Stripe account; the reason is the one the notice names).
    calloutUnrecorded: (business: string, amount: number, reason: string | null) =>
      `${business} paid ${money(amount)} by card, but it couldn’t be recorded on this deal. The money is in your Stripe account.${reason ? ` Why: ${reason}` : ''}`,
    errOff: 'Card payment isn’t available right now. Choose a cheque or e-transfer.',
    errOpen: 'The card page couldn’t open. Try again, or choose a cheque or e-transfer.',
    // The paid receipt's card line (round 2 tab 1: "Visa ••4242 · Mar 3, 2027, 2:14 p.m. · invoice 2027-014").
    paidWith: (card: string, when: string, number: string) => `${card} · ${when} · invoice ${number}`,
    feeRow: 'Processing fee',
    refundedRow: (on: string) => `Refunded ${dayYear(on)}`,
    refundedOnWay: `${STATE.refundOnItsWay} to the card`,
    creditNote: (number: string) => `Credit note ${number} (PDF)`,
    // DRAFT for /marketing: a credit note the business was sent for a refund that then did not reach the card (owner 2026-11-24: kept, marked cancelled).
    creditNoteCancelled: (number: string) => `Credit note ${number}, cancelled (PDF)`,
    creditNoteCancelledTitle: 'Credit note, cancelled',
    // A cancelled note's table rows say so too, so no line on it reads as a tax reduction that stands (/legal 2026-11-24).
    creditNoteCancelledRow: (line: string) => `Cancelled: ${line}`,
    creditNoteCancelledSub: (day: string) => `Cancelled ${day}`,
    creditNoteCancelledClosing: (number: string, amount: string) =>
      `This credit note is cancelled: the ${amount} refund did not reach the card, so invoice ${number} is not reduced by it. The number is kept on record and is not used again.`,

    // The club's deal page: a payment's line opens its own window (ask 1).
    lineSubCard: 'Recorded by itself when the card payment landed',
    lineSubRecorded: (by: string, on: string) => `Recorded by ${by}, ${day(on)}`,
    lineRefunded: (amount: number, on: string) => `Refunded ${money(amount)} ${day(on)}`,
    lineRefundPending: (amount: number) => `Refund of ${money(amount)} on its way`,
    lineOpen: (how: string) => `Open the payment: ${how}`,
    chipPending: STATE.refundOnItsWay,
    chipRefunded: 'Refunded',
    chipPartlyRefunded: 'Partly refunded',
    // A card payment the sponsor's bank took back (a dispute the club lost); nothing was refunded. The chip is the shared word,
    // the line the deal's own consequence (/marketing 2026-12-16).
    chipTakenBack: STATE.takenBack,
    lineTakenBack: 'The sponsor’s bank took this payment back. The deal is owing again.',
    chipFailed: 'Refund didn’t reach the card', // the ONE wording (CARD_REFUND_WORDS.record.pill.failed)
    // The payment's window (520).
    windowTitle: (business: string) => `${possessive(business)} payment`,
    windowEyebrow: (number: string) => `Invoice ${number}`,
    amount: 'Amount',
    ofItTax: (kind: string, tax: number) => `Of it, ${kind} ${money(tax)}`,
    paid: 'Paid',
    paidAt: (d: string, time: string) => `${day(d)} at ${time}`,
    received: 'Received',
    paidWithLabel: 'Paid with',
    how: 'How',
    fee: 'Processing fee',
    feeClub: (fee: number) => `${money(fee)}, paid by the club`,
    feeSponsor: (charged: number, business: string) => `${money(charged)} with its tax, paid by ${business}`,
    feeBookClub: 'In the General ledger as Payment processing',
    feeBookSponsor: 'In the General ledger as income under Club sponsorship and as Payment processing',
    stripeRef: 'Stripe reference',
    recorded: 'Recorded',
    recordedByItself: 'By itself when the card payment landed',
    recordedBy: 'Recorded by',
    recordedByValue: (by: string, on: string) => `${by}, ${day(on)}`,
    note: 'Note',
    voided: 'Voided',
    refund: 'Refund',
    close: 'Close',
    // The refund window (the drawing's tab 2; the shipped words where they are the same: REFUND_WORDS).
    refundAsk: (business: string) => `Refund ${possessive(business)} payment?`,
    refundLeadClub: (paid: number, on: string, number: string, fee: number) =>
      `Paid ${money(paid)} on ${day(on)} (invoice ${number}). The ${money(fee)} processing fee the club paid on it stays a cost: a refund never returns it.`,
    refundLeadSponsor: (paid: number, on: string, number: string, sponsorship: number, fee: number, left: number) =>
      `Paid ${money(paid)} on ${day(on)} (invoice ${number}): the ${money(sponsorship)} sponsorship with its tax, and a ${money(fee)} processing fee with its tax. A refund never returns the fee, so up to ${money(left)} can go back.`,
    refundLeadAgain: (refunded: number, left: number) => `${money(refunded)} has already gone back. Up to ${money(left)} can go back now.`,
    allBack: (left: number) => `${money(left)} back`,
    // Where a refund goes is said once, above both choices: it is the same card either way.
    refundTarget: (card: string) => `Either way it goes back to the card, ${card}. The sponsor’s card company decides when it shows.`,
    choiceAll: 'All of it',
    endsDeal: (place: string) => `This ends the deal. The logo comes down from ${place} and the place is free for another sponsor.`,
    endsDealClub: 'This ends the deal. The logo comes down from your website and the place is free for another sponsor.',
    /** A deal of several places (P6 A: "your home page and U11 division", "3 places"). DRAFT. */
    endsDealSeveral: (places: string) => `This ends the deal. The logo comes down from ${places} and the places are free for other sponsors.`,
    partRest: (rest: number, tax: number, of: number, kind: string) =>
      tax > 0 ? `${money(rest)} stays paid. ${money(tax)} of the ${money(of)} is ${kind}.` : `${money(rest)} stays paid.`,
    reason: 'Reason',
    reasonHint: (business: string) => `${business} reads this in the refund email.`,
    footNoEmail: 'No email address on file. Tell them yourself.',
    // DRAFT: the club's own sender details are missing, so no refund email can go (the business may well have an address).
    footClubCantEmail: 'It won’t be emailed: your sponsorships need a mailing address and a contact email.',
    buttonEnd: 'Refund, end the deal and email',
    buttonAll: (amount: number) => `Refund ${money(amount)} and email`,
    errAmount: (left: number) => `Enter an amount above $0 and up to ${money(left)}.`,
    errReason: 'Say why you’re refunding.',
    errVoidCard: 'A card payment is refunded, not voided. Open it and choose Refund.',
    errNothingLeft: 'Everything this payment can give back has already gone back. The page has been refreshed.',
    errDisputed: 'The sponsor disputed this payment with their card company, so it can’t be refunded here. Answer the dispute in Stripe.',
    errRefundOff: 'Refunds to the card aren’t available right now.',
    // After the press (said in a window the club closes: money went to a business).
    doneTitle: 'Refunded',
    doneBody: (amount: number, email: string | null) => `${money(amount)} is on its way to the card.${email ? ` We emailed ${email}.` : ''} The sponsor’s card company decides when it shows.`,
    doneEnded: 'The deal has ended and its place is free.',
    pendingBody: (amount: number) => `${money(amount)} is on its way to the card. The card company hasn’t confirmed it yet. It goes in the books when it does.`,
    failedBody: 'The card company refused the refund. Nothing was refunded and nothing changed.',
    // The "To the card" block in the payment's window (the shipped block's words: CARD_REFUND_WORDS.record).
    refundSplit: (pre: number, tax: number, kind: string) =>
      tax > 0 ? `${money(pre)} of the sponsorship and ${money(tax)} ${kind}. This refund doesn’t include the processing fee.` : 'This refund doesn’t include the processing fee.',
    reachedSub: 'The sponsor’s card company decides when it shows.',
    statusPending: (on: string, time: string) => `Stripe accepted it ${day(on)} at ${time} and is waiting on the card’s bank. It goes in the books when it reaches the card.`,
    whatFailed: (sent: string, back: string) => `Sent ${day(sent)}. The card’s bank sent it back ${day(back)}, for example because the card was closed. Its lines in the books are voided, so the money shows as still with the club. Send it another way, then record that in the Ledger.`,
    businessEmailed: 'Business emailed',
    emailedValue: (email: string, on: string) => `${email}, ${day(on)}`,
    notEmailed: 'Not emailed. Tell them yourself.',
    creditNoteLabel: 'Credit note',
    creditNoteValue: (number: string) => `${number} ↗`,
    // The money band's fourth figure (ask 4).
    figRefunded: 'Refunded',
    figRefundedSub: (amount: number, on: string) => `${money(amount)} to the card, ${day(on)}`,
    figRefundedSubPending: 'on its way to the card',
    // The deal after a full refund (the drawing's tab 3).
    calloutRefundedWithdrawn: (on: string, by: string, reason: string) => `Refunded in full and withdrawn ${day(on)} by ${by}: ${reason}`,
    hRefundedWhole: (on: string, by: string) => `refunded in full and withdrawn ${day(on)} by ${by}`,
    hRefunded: (amount: number, on: string, by: string) => `refunded ${money(amount)} ${day(on)} by ${by}`,
    listWithdrawnRefunded: (on: string) => `Withdrawn ${day(on)} · refunded`,
    logoCameDown: (on: string) => `Came down ${day(on)}, when the deal was refunded`,
    // Send the invoice (round 1 tab 5's Form received callout: "they pay by cheque or e-transfer instead").
    sendInvoice: 'Send the invoice',
    sendInvoiceAsk: (business: string) => `Send ${possessive(business)} invoice?`,
    sendInvoiceBody: 'The invoice is issued now, with its number, and emailed with how to pay by cheque or e-transfer. Their link still lets them pay by card.',
    sendInvoiceButton: 'Send the invoice',
    sentInvoice: (email: string) => `Invoice sent to ${email}.`,
    sentInvoiceNotEmailed: 'The invoice is issued. It couldn’t be emailed, so it shows on their link.',
    errCardTaken: 'They’ve already paid by card, and it couldn’t be recorded here. An invoice would bill them twice.',
    errCardPaying: 'They’re on the card page right now. Try again in a few minutes.',
    errNotFormReceived: 'This deal isn’t waiting for an invoice any more. The page has been refreshed.',
    // The refund email (the shipped refund email's subject and block).
    emailLead: (club: string, number: string) => `${club} refunded part of your sponsorship payment for invoice ${number}.`,
    emailLeadWhole: (club: string, number: string) => `${club} refunded your sponsorship payment for invoice ${number}, and the sponsorship has ended.`,
    // /legal 2026-11-26 (owner: "Yes, say it"): a refund that leaves the invoice owing says so, and how to check.
    emailStillOwing: (club: string, number: string, owing: string) =>
      `${club} shows invoice ${number} as still owing: ${owing}. Your sponsorship page shows how to pay. If you didn’t expect this, ask ${club} before you pay.`,
    // DRAFT: a refund made in Stripe that gave back all of a payment's sponsorship, on a deal the club kept.
    emailLeadAll: (club: string, number: string) => `${club} refunded your sponsorship payment for invoice ${number}.`,
    emailCreditNote: (number: string) => `Your credit note ${number} is on your sponsorship page.`,
    emailButton: 'See your sponsorship',
    // DRAFT for /marketing: the correction when a refund the business was told about did not reach their card.
    emailCancelledSubject: (club: string) => `Correction: your refund from ${club}`,
    // `number` is null on an untaxed invoice (no credit note was given).
    emailCancelled: (club: string, amount: string, number: string | null) =>
      `The ${amount} refund ${club} sent you did not reach your card, so ${number ? `credit note ${number} is cancelled and ` : ''}your invoice is not reduced by it.`, // a statement of fact; the email's own contact line says who to ask (no promise made in the club's name)
    // Needs attention (the rail's notices, in the sponsorship's words).
    notRecordedTitle: 'A sponsor’s card payment isn’t on its deal',
    dashboardRefundTitle: 'A refund made in Stripe isn’t in your books',
    // Kept for the one case the books can't take by themselves: a refund in Stripe larger than the payment holds (drifted data).
    dashboardRefundBody: (amount: string, on: string) => `${amount} went back to a sponsor’s card from your Stripe dashboard on ${on}. Record it in the Ledger, and refund from the deal’s payment next time.`,
    theSponsor: 'The sponsor',

    // ── A refund made in the club's own Stripe dashboard (Stage 6 fixes Part A, RULED 2026-11-25; every line DRAFT for /marketing and /legal) ──
    // Needs attention: it is in the books by itself; the club finishes it for the credit note and the email (ask 1).
    finishNoticeTitle: 'A refund made in Stripe needs finishing',
    // No line here promises a credit note: an untaxed invoice gets none, and neither does money the sponsor still owes.
    finishNoticeBody: (amount: string, business: string, on: string) =>
      `${amount} went back to ${possessive(business)} card from your Stripe dashboard on ${on}. It’s in the books. Finish it on the deal.`,
    // A refund on a payment the sponsor's bank already took back (a dispute the club lost): the money went back twice.
    twiceNoticeTitle: (business: string) => `${business} was paid back twice`,
    twiceNoticeBody: (amount: string, business: string, on: string) =>
      `${amount} went back to their card from your Stripe dashboard on ${on}, but their bank had already taken this payment back. Ask ${business} to send it back.`,
    // The deal page's callout (tab 1): one refund to finish, or several.
    calloutToFinish: (amount: number, on: string) => `${money(amount)} was refunded in Stripe on ${day(on)}. Finish it on the deal.`,
    calloutToFinishMany: (count: number, total: number) => `${count} refunds totalling ${money(total)} were made in Stripe. Finish each one on the deal.`,
    // The drawing's nudge (tab 1, /accounting: the note should go out within a reasonable time): said after 14 days.
    calloutWaiting: (days: number) => `Waiting ${days} days.`,
    finishButton: 'Finish the refund',
    // The payment row (tab 1) and the history line.
    lineRefundedStripe: (amount: number, on: string) => `Refunded ${money(amount)} in Stripe ${day(on)}`,
    lineRefundStripePending: (amount: number) => `Refund of ${money(amount)} from Stripe on its way`,
    lineReturnedTwice: 'Returned twice: the sponsor’s bank already took this payment back.',
    chipToFinish: 'To finish',
    chipReturnedTwice: 'Returned twice',
    hRefundedStripe: (amount: number, on: string) => `refunded ${money(amount)} in Stripe ${day(on)}`,
    hFinished: (on: string, by: string) => `finished ${day(on)} by ${by}`,
    // The "To the card" block for a refund made in Stripe (tab 2).
    madeInStripe: 'Made in Stripe',
    madeInStripeValue: (on: string, time: string, reason: string | null) =>
      `${day(on)} at ${time}, from your Stripe dashboard.${reason ? ` Stripe’s reason: ${reason}.` : ''}`,
    refundSplitStripe: (pre: number, tax: number, kind: string, fee: number, feeTax: number) => {
      const spons = pre > 0 ? `${money(pre)} of the sponsorship${tax > 0 ? ` and ${money(tax)} ${kind}` : ''}` : '';
      const back = fee > 0 ? `${money(fee)} of the processing fee${feeTax > 0 ? ' with its tax' : ''}` : '';
      return [spons, back].filter(Boolean).join(', plus ') + '.';
    },
    // Stripe's refund reason codes, in words (a code not listed shows as Stripe sent it, its underscores as spaces).
    stripeReasons: { requested_by_customer: 'requested by the customer', duplicate: 'a duplicate payment', fraudulent: 'fraudulent', expired_uncaptured_charge: 'the payment was never completed' },
    notYet: 'Not yet',
    finishedLabel: 'Finished',
    finishedValue: (by: string, on: string) => `${by}, ${day(on)}`,
    // The finish question (tab 2): Stripe's amount and day are fixed; the club gives the reason.
    finishAsk: (business: string) => `Finish ${possessive(business)} refund?`,
    finishLeadPart: (amount: number, card: string, on: string, pre: number, tax: number, kind: string) =>
      `${money(amount)} went back to ${card} from your Stripe dashboard on ${day(on)}: ${tax > 0 ? `${money(pre)} of the sponsorship and ${money(tax)} ${kind}` : 'part of the sponsorship'}.`,
    finishLeadAll: (amount: number, card: string, on: string, pre: number, tax: number, kind: string) =>
      `${money(amount)} went back to ${card} from your Stripe dashboard on ${day(on)}: all the sponsorship money in that payment${tax > 0 ? ` (${money(pre)} plus ${money(tax)} ${kind})` : ''}.`,
    finishLeadFee: (amount: number, card: string, on: string, sponsorship: number, fee: number, taxed: boolean) =>
      `${money(amount)} went back to ${card} from your Stripe dashboard on ${day(on)}: ${money(sponsorship)} of the sponsorship and ${money(fee)} of the processing fee${taxed ? ', tax included' : ''}.`,
    finishLeadFeeOnly: (amount: number, card: string, on: string) =>
      `${money(amount)} went back to ${card} from your Stripe dashboard on ${day(on)}: processing fee only.`,
    finishFeeBack: 'Refunding the processing fee to the sponsor doesn’t bring it back to the club. The club still pays Stripe’s fee and FieldLogicHQ’s fee on this payment.',
    // `after`: what the deal reads once finished (null when finishing doesn't move it, so nothing is said).
    finishPartBody: (business: string, note: string | null, emailed: boolean, after: 'paid' | 'owing' | null) =>
      `Finishing ${note ? `gives ${business} credit note ${note}, dated today${emailed ? ', and emails them about the refund' : ''}` : emailed ? `emails ${business} that it was refunded` : 'records why it was refunded'}.${
        after === 'paid' ? ' The deal stays paid.' : after === 'owing' ? ' The deal reads owing again and their link lets them pay.' : ''}`,
    choiceEnded: 'It has ended',
    choiceEndedSub: 'The logo comes down and the place is free',
    choiceOwing: 'They still owe it',
    // `withFee`: the invoice carries a processing fee the sponsor paid, so the amount and the fee are named before the club
    // chooses (owner 2026-11-27).
    choiceOwingSub: (taxed: boolean, withFee: { total: number; fee: number } | null) => {
      const named = withFee ? `${money(withFee.total)}, which includes the ${money(withFee.fee)} processing fee` : null;
      if (!taxed) return `The deal reads owing again and their link lets them pay${named ? ` ${named}` : ''}`;
      return `The deal reads owing again and their link lets them pay. No credit note, because they still owe the full invoice${named ? `, ${named}` : ''}`;
    },
    owingNeedsFee: (left: number) => `To have them still owe it, first refund the other ${money(left)} (the processing fee) in your Stripe dashboard, then finish.`,
    owingNoted: 'Part of this payment already has a credit note, so the full invoice can’t be owed again.',
    chooseFirst: 'Choose what happens to the deal.',
    // Finishing moves no money: never "Refunding…".
    finishWorking: 'Finishing…',
    // The money already left: the finish asks why it went, not why "you’re" refunding.
    finishErrReason: 'Say why it was refunded.',
    buttonFinish: (emailed: boolean) => (emailed ? 'Finish and email' : 'Finish'),
    buttonFinishEnd: (emailed: boolean) => (emailed ? 'Finish, end the deal and email' : 'Finish and end the deal'),
    errOutcome: 'Choose what happens to the deal.',
    errFinishedAlready: 'Someone already finished this refund. The page has been refreshed.',
    errNothingToFinish: 'This refund has nothing to finish any more. The page has been refreshed.',
    errOutcomeChanged: 'The deal changed since this opened. The page has been refreshed, so open the refund and finish it again.',
    finishedToast: (email: string | null) => (email ? `Finished. We emailed ${email}.` : 'Finished.'),
  },
} as const;

function lowerFirst(s: string): string {
  // A leading article ("A thank-you at the banquet") is a plain word too: the two-letter test below misses "A " because
  // the second character is a space. A name or an acronym ("HST", "UAT Rep Club") keeps its capital.
  return s && (/^[A-Z][a-z]/.test(s) || /^A\s/.test(s)) ? s[0].toLowerCase() + s.slice(1) : s;
}

/** The sentence a barred address carries (the Offer window, the deal's page and Offer again's rows). */
export function barSentence(bar: EmailBar, club: string): string | null {
  if (!bar) return null;
  if (bar.kind === 'unsubscribed') return DEAL_WORDS.offer.barUnsubscribed(bar.on);
  if (bar.kind === 'do_not_offer') return DEAL_WORDS.offer.barDoNotOffer(bar.on);
  if (bar.kind === 'stopped_everywhere') return DEAL_WORDS.offer.barEverywhere;
  return DEAL_WORDS.offer.barFamily(club);
}

/**
 * Where a deal's logo goes up, each kind once in the deal's order (drawing tab 4: "your home page, the division’s pages and
 * the tournament’s page"); two of a kind say it in the plural. One place reads exactly as `deal.logoWhere` always has.
 */
export const logoWhereAll = (kinds: readonly SponsorPlaceKind[]): string =>
  joinWithAnd(kindsOf(kinds).map(({ kind, many }) => (many ? DEAL_WORDS.deal.logoWhereMany : DEAL_WORDS.deal.logoWhere)[kind]));
