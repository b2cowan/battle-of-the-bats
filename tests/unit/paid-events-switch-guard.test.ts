/**
 * THE PAID EVENTS SWITCH (owner ruling 2026-11-30, Board Ready Stage 5 Part 4 — lib/paid-events-open.ts): paid events have their
 * own switch, separate from Events, opened by ONE reviewed commit (no date clause): the switch commit of 2026-12-09 (owner: "go,
 * accept all your recommendations"), with the 2026-12-10 policy versions that describe paid events. This test holds:
 *   1. the rule — the constant ON, read only through `paidEventsOpen()`, which still asks Events first;
 *   2. the BEHAVIOUR now open — it does not import `_paid-events-open-for-test.ts`, so it sees the product as shipped: the Club
 *      events refund row shows, and a connected club needs the Payments Terms version that names event tickets;
 *   3. the SOURCE — every paid door still asks the one question, so turning the constant back off closes them all again (the
 *      emergency off), and a new door that bypasses it fails the build; the database's own hold (a priced event refuses the
 *      six-argument sign-up) and the books heading (never seeded) stand too.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PAID_EVENTS_OPEN, paidEventsOpen } from '../../lib/paid-events-open.ts';
import { signupBox } from '../../lib/club-event-signup.ts';
import { refundCardShows, refundSourceShows, refundSourcesShown, refundWordsFor } from '../../lib/refund-words.ts';
import { FREE_EVENT } from '../../lib/club-event-price.ts';
import { EVENT_TICKETS_TERMS_VERSION, eventTermsAgreed } from '../../lib/club-event-card.ts';
import { PAYMENTS_TERMS_VERSION } from '../../lib/online-payment-words.ts';
import { publishedVersions } from '../../lib/legal-documents.ts';
import { NO_SIGNUP, type ClubEvent } from '../../lib/club-events.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});

describe('the paid events switch is one constant, on, with no date, and opens only where Events does', () => {
  it('is exported as a boolean, on, and read through paidEventsOpen()', () => {
    assert.equal(PAID_EVENTS_OPEN, true, 'opened by the switch commit (owner 2026-12-09)');
    assert.match(read('lib/paid-events-open.ts'), /export const PAID_EVENTS_OPEN: boolean = true;/);
    assert.match(read('lib/paid-events-open.ts'), /2026-11-30/, 'the comment names the ruling');
    assert.match(read('lib/paid-events-open.ts'), /2026-12-09/, 'and the go that opened it');
  });
  it('opened with the policy versions that describe paid events, never ahead of them', () => {
    // The Privacy Policy, Data Terms and Terms version and the Payments Terms version that name paid events are registered.
    for (const doc of ['privacy', 'terms', 'data-terms', 'payments'] as const) {
      assert.ok(publishedVersions(doc).includes('2026-12-10'), `${doc}: the paid-events version is registered`);
    }
    assert.equal(EVENT_TICKETS_TERMS_VERSION, PAYMENTS_TERMS_VERSION, 'the version a card club must agree to is the one in force');
  });
  it('has no date clause, and asks Events first', () => {
    const src = code('lib/paid-events-open.ts');
    assert.doesNotMatch(src, /tournamentToday|POLICY_VERSION|Date\(/, 'it never opens by itself');
    assert.match(src, /if \(!eventsOpen\(\)\) return false;/);
    assert.match(src, /\|\| eventsOpenOnThisServer\(\)/, 'the local dev server on the dev database, as Events');
  });
  it('the test seam is a global, never an environment variable, and no app code sets it', () => {
    assert.doesNotMatch(code('lib/paid-events-open.ts'), /process\.env\./);
    const hits = ['app', 'components', 'lib'].flatMap(d => walk(d))
      .filter(f => /\.(ts|tsx)$/.test(f) && f !== 'lib/paid-events-open.ts' && /__PAID_EVENTS_OPEN_FOR_TESTS__/.test(read(f)));
    assert.deepEqual(hits, []);
  });
  it('is open here, by the constant alone (the unit runner is neither next dev nor a test that set the seam)', () => {
    assert.equal(paidEventsOpen(), true);
  });
});

describe('if it is ever closed again, a priced event refuses sign-up and never falls back to free', () => {
  const event: ClubEvent = {
    id: 'e1', name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
    startTime: '18:00', endTime: null, venueId: 'v1', location: 'Hall', locationAddress: null, shownTo: 'everyone', about: null,
    cancelledAt: null, signup: { ...NO_SIGNUP, on: true, spots: 120 },
    paid: { ...FREE_EVENT, kind: 'adult_child', adultCents: 4000, childCents: 1500, howToPay: 'E-transfer' },
  };
  it('the box reads closed, never open', () => {
    // `notOpen` (2026-12-16): the page words it "aren't open right now" rather than as a closing the club chose.
    assert.deepEqual(signupBox(event, 0, '2027-06-01T12:00:00.000Z', false, 'closed'), { kind: 'closed', onDay: null, notOpen: true });
  });
  it('the server asks the switch before it reads a price (the box, the press, the list)', () => {
    const money = code('lib/club-event-money-server.ts');
    assert.match(money, /if \(!paidEventsOpen\(\)\) return 'closed';/);
    const signup = code('lib/club-event-signup-server.ts');
    // Session 3: how the club is paid is read only while open; with no way there are no terms, and a priced event is closed.
    assert.match(signup, /const way = priced && paidEventsOpen\(\) \? await readEventCardClub\(org\.id\) : null;/);
    assert.match(signup, /const terms = way \? await readPublicPaidTerms\(org\.id, event, way\) : null;/);
    assert.match(signup, /if \(priced && !terms\) return \{ ok: false, status: 409, error: SW\.box\.notOpen \};/);
    assert.match(signup, /const moneyOf = paidEventsOpen\(\) \? await readSignupMoney/);
  });
  it('the database holds it too: the six-argument place (older code, staging) refuses a priced event as closed', () => {
    const mig = read('supabase/migrations/578_a_club_event_takes_a_price_and_holds_spots.sql');
    assert.match(mig, /or \(v_event\.price_kind <> 'free' and p_paid is null\) then\s+raise exception using errcode = 'ES001'/);
    assert.match(mig, /return club_event_signup_place\(p_org, p_event, p_ref, p_contact, p_people, p_answers, null::jsonb\);/);
  });
});

describe('every paid door asks the one question (source holds)', () => {
  it('the club’s "families can’t sign up" reads say nothing while paid events are closed', () => {
    const shut = code('lib/club-event-shut-server.ts');
    assert.match(shut, /if \(!paidEventsOpen\(\) \|\| !meantOpen\(event\)\) return null;/);
    assert.match(shut, /if \(!paidEventsOpen\(\)\) return null;/);
  });
  it('the census: exactly these files ask the switch (a new door is added here on purpose, with its own check below)', () => {
    const askers = ['app', 'components', 'lib'].flatMap(d => walk(d))
      .filter(f => /\.(ts|tsx)$/.test(f) && f !== 'lib/paid-events-open.ts' && /paidEventsOpen\(\)/.test(code(f)))
      .sort();
    assert.deepEqual(askers, [
      'app/[orgSlug]/events/[eventSlug]/page.tsx',
      'app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx',
      'app/api/admin/accounting/coming-due/route.ts',
      'app/api/admin/accounting/event-bills/[paymentId]/route.ts',
      'app/api/admin/events/[eventId]/cancel/route.ts',
      'app/api/admin/events/[eventId]/move/route.ts',
      'app/api/admin/events/[eventId]/refunds/[refundId]/route.ts',
      'app/api/admin/events/[eventId]/route.ts',
      'app/api/admin/events/[eventId]/signups/[signupId]/receipt/route.ts',
      'app/api/admin/events/[eventId]/signups/[signupId]/route.ts',
      'app/api/admin/events/[eventId]/signups/route.ts',
      'app/api/admin/events/[eventId]/withdraw/[requestId]/route.ts',
      'app/api/admin/events/paid-setup/route.ts',
      'app/api/admin/payouts/route.ts',
      'app/api/admin/payouts/state/route.ts',
      'app/api/admin/public-site/route.ts',
      'app/api/coaches/[orgSlug]/teams/[teamId]/allocations/route.ts',
      'app/api/coaches/[orgSlug]/teams/[teamId]/event-bills/[paymentId]/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/email-my-link/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/route.ts',
      'components/admin/kit/club/events/EventPage.tsx',
      'components/admin/kit/club/events/EventWindow.tsx',
      'components/admin/kit/club/events/EventsScreen.tsx',
      'components/admin/kit/club/events/WhosComing.tsx',
      'lib/club-event-money-server.ts',
      'lib/club-event-shut-server.ts',
      'lib/club-event-signup-server.ts',
      'lib/club-event-team-bill-server.ts',
      'lib/club-event-team-list-server.ts',
      'lib/club-events-server.ts',
      'lib/club-fiscal-reads.ts',
      'lib/club-money-reads.ts',
      'lib/help-content/held.ts',
      // Club seats Stage 2 (ruling 6): GST/HST is asked with Sponsorships OR paid events open (`gstHstShows`).
      'lib/money-setup.ts',
      'lib/online-payment-owner-notices.ts',
      'lib/refund-words.ts',
    ].sort());
  });
  it('part 5 session 3 part 2a: a team bill shows in Coming due, opens, and is previewed to a head coach only while open', () => {
    assert.match(code('app/api/admin/accounting/coming-due/route.ts'), /paidEventsOpen\(\) \? readTeamBills\(ctx\.org\.id, \{ owed: true \}\) : Promise\.resolve\(\[\]\)/);
    assert.equal((code('app/api/admin/accounting/event-bills/[paymentId]/route.ts').match(/if \(!paidEventsOpen\(\)\) return NextResponse\.json\(\{ error: 'Not found' \}, \{ status: 404 \}\);/g) ?? []).length, 2);
    assert.match(code('lib/club-event-team-list-server.ts'), /const units = paidEventsOpen\(\) && isPriced\(event\.paid\) \? unitPrices\(event\.paid\) : null;/);
  });
  it('part 5 session 3 part 2b: the coach\'s bill door answers only while open, and the club\'s Coming due cards count team bills only while open', () => {
    assert.equal((code('app/api/coaches/[orgSlug]/teams/[teamId]/event-bills/[paymentId]/route.ts').match(/if \(!paidEventsOpen\(\)\) return/g) ?? []).length, 2);
    assert.match(code('app/api/coaches/[orgSlug]/teams/[teamId]/allocations/route.ts'), /if \(eventBillId && \(!paidEventsOpen\(\) \|\| !isUuid\(eventBillId\)\)\) return/);
    assert.match(code('lib/club-event-team-bill-server.ts'), /if \(!paidEventsOpen\(\) \|\| !isUuid\(teamId\)\) return \{ rows: \[\], beside: await readBeside\(\[\]\), bills: new Map\(\) \};/);
    assert.match(code('lib/club-money-reads.ts'), /paidEventsOpen\(\) \? readTeamBills\(orgId, \{ owed: true \}\) : Promise\.resolve\(\[\]\)/);
    assert.match(code('lib/club-fiscal-reads.ts'), /paidEventsOpen\(\) \? readTeamBills\(orgId, \{ owed: true \}\) : Promise\.resolve\(\[\]\)/);
  });
  it('the doors the census added: Cancel refunds only while open, a refund\'s own route answers only while open, the list reads refunds only while open, the event page draws its refund lines only while open', () => {
    assert.match(code('app/api/admin/events/[eventId]/cancel/route.ts'), /if \(paidEventsOpen\(\)\) \{/);
    assert.match(code('app/api/admin/events/[eventId]/refunds/[refundId]/route.ts'), /if \(!paidEventsOpen\(\)\) return NextResponse\.json\(\{ error: 'Not found' \}, \{ status: 404 \}\);/);
    assert.match(code('app/api/admin/events/[eventId]/signups/route.ts'), /paidEventsOpen\(\) \? (?:await )?readRefundList\(ctx\.org\.id, event\.id\) : (?:Promise\.resolve\(\[\]\)|\[\])/);
    const page = code('components/admin/kit/club/events/EventPage.tsx');
    assert.match(page, /const preview = paidEventsOpen\(\) && who\.data \?/);
    assert.match(page, /e\.shownTo === 'everyone' && paidEventsOpen\(\) && \(!e\.cancelledAt \|\| cardRefunds\.length > 0\)/);
  });
  it('online payments Stage 3 Session B: Payouts says what connecting does to priced events, and the terms words name events, only while open', () => {
    assert.match(code('app/api/admin/payouts/route.ts'), /const pricedEvents = !isTournamentTier\(ctx\.org\.planId\) && hasModuleEntitlement\(ctx\.org, 'module_events'\) && paidEventsOpen\(\);/);
    assert.match(code('app/api/admin/payouts/state/route.ts'), /eventTermsClosed: program === 'event' && paidEventsOpen\(\) && !eventTermsAgreed\(row\?\.terms_version\)/);
    assert.match(code('components/admin/kit/club/events/EventsScreen.tsx'), /currentOrg && paidEventsOpen\(\) && \(/);
    assert.match(code('lib/online-payment-owner-notices.ts'), /hasModuleEntitlement\(org, 'module_events'\) && paidEventsOpen\(\) && !eventTermsAgreed\(agreed\)/);
  });
  it('no paid route answers while closed', () => {
    // The refund policy route is NOT here since refund wording per source (owner 2026-11-30): the Settings card holds every
    // source's words and answers where the card shows; its club events row and words stay closed (the next test).
    assert.match(code('app/api/admin/events/paid-setup/route.ts'), /if \(!paidEventsOpen\(\)\) return /);
    // Club seats Stage 2 (ruling 6): GST/HST is asked once and answers wherever something the club sells can carry it —
    // Sponsorships on the plan, or paid events open — so it no longer closes with paid events alone.
    assert.match(code('app/api/admin/org-settings/gst-hst/route.ts'), /if \(!gstHstShows\(ctx\.org\)\) return \{ ctx: null, refused: closed\(\) \};/);
    assert.match(code('lib/money-setup.ts'), /return paidEventsOpen\(\) \|\| planCarriesModule\(org, 'module_sponsorships'\);/);
    // Session 4B (mig 589): the answer to Ask to withdraw, and the receipt (the club's and the family's). Every handler asks.
    for (const r of [
      'app/api/admin/events/[eventId]/withdraw/[requestId]/route.ts',
      'app/api/admin/events/[eventId]/signups/[signupId]/receipt/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/route.ts',
      // Session 4B Session 2 (mig 592): Move this event, and Email me my link (every sign-up, free included; ruling 6).
      'app/api/admin/events/[eventId]/move/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/email-my-link/route.ts',
    ]) {
      const src = code(r);
      const handlers = src.match(/export (?:async function|const) (?:GET|POST|PATCH|DELETE)\b/g) ?? [];
      assert.ok(handlers.length > 0, r);
      // Email me my link is a camp's too (Stage 7 Session 4): which switch it asks follows what the page is.
      const asks = /if \(!paidEventsOpen\(\)\) return |if \(!found \|\| !\(camp \? campsOpen\(\) : paidEventsOpen\(\)\)\) return /g;
      assert.equal((src.match(asks) ?? []).length >= handlers.length, true, `${r}: every handler asks`);
    }
    // The family's Ask to withdraw rides the shipped Your sign-up route, behind the same question.
    assert.match(code('app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/route.ts'), /'withdraw'[\s\S]*?if \(!paidEventsOpen\(\)\) return /);
    assert.match(code('app/api/admin/events/[eventId]/signups/[signupId]/route.ts'), /if \(money && !paidEventsOpen\(\)\) return /);
    // Session 4B Session 2: the Move door reads who it would tell only while open (null otherwise: no door, the window unlocked);
    // "Already signed up?" and the dead-link page's form ride the same question.
    assert.match(code('app/api/admin/events/[eventId]/route.ts'), /paidEventsOpen\(\) && \(event\.shownTo === 'everyone' \|\| teamsSignUp\(event\.signup\)\) \? readMoveStanding/);
    assert.match(code('app/[orgSlug]/events/[eventSlug]/page.tsx'), /const linkOpen = event\.camp \? campsOpen\(\) && \([^;]*\) : paidEventsOpen\(\);\s*const linkApiUrl = linkOpen \? linkPath : null;/);
    assert.match(code('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx'), /const linkAgain = paidEventsOpen\(\) && !!found;/);
    assert.match(code('components/public/YourEventSignup.tsx'), /const moveShown = p\.withdrawOpen && !!m\.money;/);
  });
  it('the Club events refund row is open now (shown, saved, used), and still asks the switch, so closing it hides it again', () => {
    for (const planId of ['league', 'club', 'club_large'] as const) {
      const org = { planId, subscriptionStatus: 'active' as const, enabledAddons: [] };
      assert.equal(refundCardShows(org), true, planId);
      assert.equal(refundSourceShows(org, 'event'), true, `${planId}: the Club events row`);
      assert.ok(refundSourcesShown(org).includes('event'), planId);
      assert.equal(refundWordsFor(org, 'event', 'Club policy.', { event: 'Event words.' }), 'Event words.', 'saved event words are used');
    }
    assert.match(code('lib/refund-words.ts'), /if \(source === 'event' && !paidEventsOpen\(\)\) return false;/);
    const route = code('app/api/admin/org-settings/refund-policy/route.ts');
    assert.match(route, /!isRefundSource\(body\.source\) \|\| !refundSourceShows\(s\.ctx\.org, body\.source\)/, 'the server refuses a source the club can’t show');
    assert.match(route, /sources: refundSourcesShown\(s\.ctx\.org\)\.map/, 'and lists only the ones it can');
  });
  it('no line on the Refund policy card names paid events', () => {
    // The card's only event words are the events row's own (its name and hint), drawn only for a listed source.
    const card = read('components/admin/kit/club/RefundPolicyCard.tsx');
    const words = card.slice(card.indexOf('export const REFUND_POLICY_WORDS'), card.indexOf('const W = REFUND_POLICY_WORDS;'));
    assert.doesNotMatch(words.replace(/^\s*eventHint:.*$/m, ''), /paid event|club event|ticket/i);
  });
  it('no price or tax control appears, and a save writes no price', () => {
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /const pricing = paidOn && \(draft\.shownTo === 'everyone' \|\| staffEvent\) && draft\.signupsOn;/);
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /const paidOn = paidEventsOpen\(\);/);
    // And only a save that carries the price section writes one (a window opened before the switch never turns a price Free).
    assert.match(code('lib/club-events-server.ts'), /const priceColumns = \(p: CheckedEventDraft\['paid'\], draft: ClubEventDraft\) => \(paidEventsOpen\(\) && typeof draft\.priceKind === 'string' \?/);
    // The GST/HST row (Accounting › Setup, or Settings › Money without Accounting) shows only where `gstHstShows` says.
    assert.match(code('components/admin/kit/club/money-setup/MoneySettings.tsx'), /const showsGst = !!currentOrg && gstHstShows\(currentOrg\)/);
  });
  it('no Mark received or undo door renders, and the treasurer gets no Settings row', () => {
    assert.match(code('components/admin/kit/club/events/WhosComing.tsx'), /const m = paidEventsOpen\(\) \? s\.money : null;/);
    // Club seats Stage 2B: the treasurer's Settings row is gone (GST/HST moved to Accounting › Setup), kept only where the club's
    // money settings stay on Settings (League Plus, ask 2B-1).
    assert.match(code('lib/admin-kit-nav.ts'), /role === 'treasurer' && treasurerMoneyOnSettings/);
  });
  it('no club is offered the Club events books heading: it is never seeded, only made by a priced save or a payment', () => {
    for (const f of ['578_a_club_event_takes_a_price_and_holds_spots.sql', '581_a_club_event_is_paid_by_card_or_bank.sql']) {
      const mig = read(`supabase/migrations/${f}`);
      const outsideFunctions = mig.replace(/\$\$[\s\S]*?\$\$/g, '');
      assert.doesNotMatch(outsideFunctions, /insert into (public\.)?budget_(categories|items)/i, f);
    }
    // Walk §603 call 1: made at the club's first priced save — and prices are written only while open (priceColumns, above).
    assert.match(code('lib/club-events-server.ts'), /if \(!written \|\| !paidEventsOpen\(\) \|\| written\.price_kind === 'free'\) return;/);
  });
  it('Session 3: every card and bank door asks the one question', () => {
    const page = code('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx');
    assert.match(page, /const back = paidEventsOpen\(\) && onlinePaymentsOn\(\) \? await readEventReturn\(sp, orgSlug, eventSlug, token\) : null;/);
    // One app S3: a sign-up the record counts as paid or clearing never reads "Nothing was charged" (`settled`).
    assert.match(page, /if \(sp\.left === '1' && paidEventsOpen\(\) && !settled\)/);
    assert.match(page, /const settled = !!found\?\.mine\.ok && \(found\.mine\.signup\.money\?\.state === 'paid' \|\| found\.mine\.signup\.money\?\.state === 'clearing'\);/);
    assert.match(code('app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/route.ts'), /if \(body\?\.action === 'left'\) \{\s+if \(!paidEventsOpen\(\)\) return /);
    // A payment page opens only on a record the press held, and that press reads a card club only while open (above).
    assert.match(code('lib/club-event-signup-server.ts'), /if \(charge && !check\?\.free\) \{/);
  });
  it('Session 3: a connected club is refused until it agrees to terms naming event tickets, except on the local dev server', () => {
    // Online payments Stage 1 Session A (L1): the next version (who is told about event money, the late refund's fee) moved it; it is
    // dated its promote day, 2026-12-16; since camps opened, one agreement covers events and camps (owner 2027-01-01).
    assert.equal(EVENT_TICKETS_TERMS_VERSION, '2027-01-01', 'the Payments Terms version that names event tickets');
    assert.equal(eventTermsAgreed('2026-11-28', false), false, 'an earlier version does not cover them');
    assert.equal(eventTermsAgreed('2026-12-10', false), false, 'nor the version before Stage 1’s, which a club agrees to again');
    assert.equal(eventTermsAgreed('2026-12-16', false), false, 'an agreement from before camps is asked again');
    assert.equal(eventTermsAgreed('2027-01-01', false), true, 'the version that names them does');
    // /review 2026-12-09: the old placeholder sorts after every date as text; it is never an agreement to event tickets.
    assert.equal(eventTermsAgreed('placeholder-counsel-pending', false), false, 'the placeholder is not a dated agreement');
    assert.equal(eventTermsAgreed(null, false), false);
    assert.equal(eventTermsAgreed(null, true), true, 'the local dev server on the dev database (owner ruling 2026-12-01 ask 1)');
    // Online payments Stage 5 (C1): the terms are the one gate's last question for events.
    assert.match(code('lib/club-event-card-server.ts'), /clubCanTakePayments\(door, facts, \{ termsAgreed: eventTermsAgreed\(row\.terms_version\) \}\)/);
    assert.match(code('lib/club-event-card-server.ts'), /if \(why === 'terms'\) return \{ kind: 'card', ready: false, why: 'terms'/);
    // Refused, never Hold my spots instead (/legal Session 3 item 7).
    assert.match(code('lib/club-event-money-server.ts'), /if \(way\.kind === 'card' && !way\.ready\) return null;/);
  });
  it('paid help lives only in its own section, which shows because paid events are open (and is held again if they close)', () => {
    const help = read('lib/help-content/org.tsx');
    const start = help.indexOf("id: 'club-events-paid',");
    const end = help.indexOf("id: 'club-sponsorships',", start);
    assert.ok(start > 0 && end > start, 'the held paid-events section, and the section after it');
    const outside = help.slice(0, start) + help.slice(end);
    assert.doesNotMatch(outside, /Hold my spots|Mark received on an event|Club events heading|Paying pill|Refund and take off the list/,
      'no paid door is named outside the held section');
    assert.match(help.slice(start, end), /Hold my spots/, 'the held section describes the paid flow');
    assert.match(read('lib/help-content/held.ts'), /\.\.\.\(paidEventsOpen\(\) \? \[\] : \['club-events-paid'\]\)/,
      'the section is held while paid events are closed');
  });
});
