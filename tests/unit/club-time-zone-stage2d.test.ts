/**
 * ════════════════════════════════════════════════════════════════════
 * THE CLUB'S OWN CLOCK ON THE FAMILY-FACING EVENT, CAMP, SPONSOR AND PAY PAGES (Club time zone plan, Stage 2, sub-stage 2D).
 *
 * What 2D moves (the pages' OWN judgment, which nothing else states): an event's page, its title and its link-preview card
 * say "ended" on the club's day, as the sitemap and the club's lists already did.
 * What 2D deliberately LEAVES on Toronto, each pinned below so the stage that moves it has to change a test on purpose:
 *   - what the database decides on Toronto's clock until Stage 3b: an event's start, the family's last moment, the sign-up
 *     close (mig 569), the clean-up (mig 644), a camp's early-bird price (club_camp_signup_place, mig 666), a sponsor
 *     invoice's issue day when paid by card (club_sponsor_card_land, mig 599);
 *   - the family's sign-up link (30 days after the event): the camp and event emails choose which link to send on Toronto's
 *     day (Stage 3) and the club's "Send the link again" judges it too (Stage 4). /review of 2D (2026-12-24) found that moving
 *     the doors alone let "Email me my link" retire a camp family's receipts link and mail a sign-up link the page refused
 *     (a club east of Toronto, the hour after its midnight on the last day);
 *   - a sponsor's logo window ("while the deal runs"): the deal's sponsor places stop showing on Toronto's day;
 *   - a sponsor invoice's issue day by cheque, which the club's own Send invoice also writes (Stage 4);
 *   - every money day a family reads (paid, refunded, clearing, taken back), which the receipt and the emails also state:
 *     split off as 2D2, to move with Stage 3;
 *   - a withdraw request's "asked on" and "couldn't approve on" days, which the club's request card shows (Stage 4).
 * Instants are pinned where the zones disagree: 2027-01-16 06:00Z is Sat 1:00 a.m. in Toronto (−5) and Fri 11:00 p.m. in
 * Vancouver (−7 all year on this machine's tz data; club-time-zone-stage2b.test.ts asserts that first).
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it, mock, afterEach } from 'node:test';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode, readSource } from './_source-code.ts';
import { publicEventState } from '../../lib/club-event-public.ts';
import { signupBox, signupClosesAt, signupLinkWorks, eventStartsAt } from '../../lib/club-event-signup.ts';
import { linkTakesLogo } from '../../lib/club-sponsorship-deals.ts';
import { sessionPricePublic } from '../../lib/club-event-camp.ts';
import { tournamentToday } from '../../lib/timezone.ts';
import type { ClubEvent } from '../../lib/club-events.ts';

const TORONTO = 'America/Toronto';
const VANCOUVER = 'America/Vancouver';
/** Sat 16 Jan 1:00 a.m. Toronto; Fri 15 Jan 11:00 p.m. Vancouver. */
const NOW = Date.parse('2027-01-16T06:00:00Z');
const FRIDAY = '2027-01-15';
const SATURDAY = '2027-01-16';
const LINK_REASON = "tz-default: the link's 30 days, which the camp and event emails (Stage 3) and the club's Send the link again (Stage 4) also judge";
const LOGO_REASON = `tz-default: "while the deal runs", which the deal's sponsor places also judge on Toronto's day (club-sponsorships-server)`;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

afterEach(() => mock.timers.reset());

/** An Everyone event, its sign-up on, that ended on `endsOn` (a timed one-day event, 6:00 p.m.). */
const eventEnding = (endsOn: string, extra: Partial<ClubEvent> = {}) => ({
  id: 'e1', name: 'Year-end banquet', kind: 'event', startsOn: endsOn, endsOn, allDay: false, startTime: '18:00', cancelledAt: null,
  shownTo: 'everyone', signup: { on: true, who: 'family', spots: null, closesOn: null }, ...extra,
}) as unknown as ClubEvent;

/** The public event read, loaded with its club in `timeZone` (or none: a club row with no zone reads Eastern). */
function eventReads(timeZone: string | undefined, event: ClubEvent, seen: { door: string; today: string | undefined }[] = []) {
  const org = { id: 'org1', slug: 'riverdale', name: 'Riverdale', ...(timeZone ? { timeZone } : {}) };
  const load = billingTestLoader({
    './club-page-meta': { getClubBySlug: async () => org },
    './public-club-access': { publicClubRefusal: () => null },
    './club-events-server': { readPublicEvent: async () => event, readClubEvents: async () => [], readEventPagePaths: async () => [], readListedEvents: async () => [], readSignupEvents: async () => [] },
    './club-event-team-row': { eventReaches: () => true },
    './club-event-public': { eventPagePath: (s: string) => `/events/${s}` },
    './club-events': { comingUpWhen: () => '' },
    './club-event-camp': { isCampKind: (k: string) => k === 'camp' },
    './camps-open': { campsOpen: () => true },
    './club-event-signup-server': {
      openEventSignup: async (_t: string, _at: unknown, today?: string) => { seen.push({ door: 'event', today }); return { ok: false }; },
      readEventSignupForm: async () => ({ questions: [], documents: [], stamp: '' }), readPeopleComingMany: async () => new Map(), readSignupBox: async () => ({ kind: 'none' }),
    },
    './club-camp-signup-server': {
      openCampSignup: async (_t: string, _at: unknown, today?: string) => { seen.push({ door: 'camp', today }); return { ok: false }; },
      readCampBox: async () => ({ kind: 'none' }), readCampSignupForm: async () => ({ questions: [], documents: [], stamp: '' }),
    },
  });
  return load('lib/club-event-public-server.ts') as typeof import('../../lib/club-event-public-server.ts');
}

describe('2D: the event read carries the club\'s own today, and the event page decides "ended" on it (readClubEventPage)', () => {
  it('at 06:00Z the read\'s day is Friday for a Vancouver club, Saturday for Toronto, and Saturday for a club with no zone', async () => {
    mock.timers.enable({ apis: ['Date'], now: NOW });
    const e = eventEnding(FRIDAY);
    assert.equal((await eventReads(VANCOUVER, e).readClubEventPage('riverdale', 'banquet-2027'))?.today, FRIDAY);
    assert.equal((await eventReads(TORONTO, e).readClubEventPage('riverdale', 'banquet-2027'))?.today, SATURDAY);
    assert.equal((await eventReads(undefined, e).readClubEventPage('riverdale', 'banquet-2027'))?.today, SATURDAY, 'no zone = Toronto');
  });

  it('an event that ended on Friday is still "coming" on a Vancouver club\'s page at 11:00 p.m. Friday, and "ended" in Toronto', async () => {
    mock.timers.enable({ apis: ['Date'], now: NOW });
    const e = eventEnding(FRIDAY);
    const vancouver = (await eventReads(VANCOUVER, e).readClubEventPage('riverdale', 'banquet-2027'))!;
    const toronto = (await eventReads(TORONTO, e).readClubEventPage('riverdale', 'banquet-2027'))!;
    assert.equal(publicEventState(vancouver.event, vancouver.today), 'coming');
    assert.equal(publicEventState(toronto.event, toronto.today), 'ended');
  });
});

describe('2D: the family\'s link keeps Toronto\'s day at every door, with the emails that carry it (pinned, /review of 2D)', () => {
  it('Your sign-up hands the link\'s door no day of its own, for a Vancouver club\'s event and camp (the door reads Toronto\'s)', async () => {
    mock.timers.enable({ apis: ['Date'], now: NOW });
    const seen: { door: string; today: string | undefined }[] = [];
    await eventReads(VANCOUVER, eventEnding('2026-12-16'), seen).readEventSignupMine('riverdale', 'banquet-2026', 'tok');
    await eventReads(VANCOUVER, eventEnding('2026-12-16', { kind: 'camp' } as Partial<ClubEvent>), seen).readCampSignupMine('riverdale', 'camp-2026', 'tok');
    assert.deepEqual(seen, [{ door: 'event', today: undefined }, { door: 'camp', today: undefined }]);
  });
  it('a link whose last day is Friday has stopped at 06:00Z for every club (Toronto\'s Saturday)', () => {
    mock.timers.enable({ apis: ['Date'], now: NOW });
    assert.equal(signupLinkWorks(eventEnding('2026-12-16'), tournamentToday()), false);
  });
  it('no page or door reads the link on the club\'s day; the page names why', () => {
    const page = readSource('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx');
    assert.match(page, new RegExp(`signupLinkWorks\\(found\\.event, tournamentToday\\(\\)\\)\\) \\{ // ${esc(LINK_REASON)}`));
    const API = 'app/api/public/events/[orgSlug]/[eventSlug]';
    for (const f of ['app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx', 'lib/club-event-public-server.ts',
      `${API}/your-sign-up/[token]/route.ts`, `${API}/your-sign-up/[token]/receipt/route.ts`, `${API}/email-my-link/route.ts`]) {
      const code = readCode(f);
      assert.doesNotMatch(code, /open(?:Event|Camp)Signup\([^)]*\.today\)/, `${f}: a link door handed the club's day`);
      assert.doesNotMatch(code, /send(?:Event|Camp)Links\)?\([^)]*\.today\)/, `${f}: a link email handed the club's day`);
      assert.doesNotMatch(code, /signupLinkWorks\([^)]*\.today\)/, `${f}: the link judged on the club's day`);
    }
  });
});

describe('2D: a sponsor\'s logo window keeps Toronto\'s day, with the deal\'s places (pinned, /review of 2D)', () => {
  it('a paid deal that runs through Friday no longer takes its logo at 06:00Z (Toronto\'s Saturday), for every club', () => {
    mock.timers.enable({ apis: ['Date'], now: NOW });
    assert.equal(linkTakesLogo({ state: 'paid', endsOn: FRIDAY }, false, tournamentToday()), false);
    assert.equal(linkTakesLogo({ state: 'paid', endsOn: FRIDAY }, false, FRIDAY), true);
  });
  it('both callers read Toronto\'s day and name why; the rule takes no zone', () => {
    assert.match(readSource('lib/sponsor-deal-view.ts'), new RegExp(`takesLogo: linkTakesLogo\\(deal, !!b\\.logo_sent_at, tournamentToday\\(\\)\\), ${esc(`// ${LOGO_REASON}`)}`));
    assert.match(readSource('app/api/public/sponsorship/[token]/logo/route.ts'), new RegExp(`tournamentToday\\(\\)\\)\\) \\{ ${esc(`// ${LOGO_REASON}`)}`));
    assert.match(readCode('lib/club-sponsorship-deals.ts'), /export function linkTakesLogo\(d: Pick<ClubDeal, 'state' \| 'endsOn'>, logoSent: boolean, today: string\): boolean \{/);
  });
});

describe('2D: what the database decides stays on Toronto\'s clock until Stage 3b (pinned, not converted)', () => {
  it('sign-ups that close at the end of Friday are closed at 06:00Z for every club: club_event_signups_close_at reads Toronto', () => {
    const e = { ...eventEnding('2027-01-20'), signup: { on: true, who: 'family', spots: null, closesOn: FRIDAY } } as unknown as ClubEvent;
    assert.equal(signupClosesAt(e), '2027-01-16T05:00:00.000Z', 'the end of Friday in Toronto');
    assert.equal(signupBox(e, 0, new Date(NOW).toISOString()).kind, 'closed');
    assert.match(readCode('lib/club-event-signup.ts'), /export function signupClosesAt\(e: SignupEvent\): string \{/, 'no zone parameter until 3b moves the database with it');
  });
  it('an event\'s start is its wall clock read in Toronto (club_event_starts_at)', () => {
    assert.equal(eventStartsAt({ startsOn: FRIDAY, allDay: false, startTime: '18:00' }), '2027-01-15T23:00:00.000Z');
  });
  it('a camp\'s early-bird price is read on Toronto\'s day, the day club_camp_signup_place charges it on', () => {
    const s = { priceCents: 22500, earlyPriceCents: 20000 };
    // Early bird through Friday. The pages read the price on Toronto's day (Saturday at 06:00Z): the full price, as charged.
    assert.equal(sessionPricePublic(s, { earlyBirdUntil: FRIDAY }, SATURDAY), '$225.00');
    assert.equal(sessionPricePublic(s, { earlyBirdUntil: FRIDAY }, FRIDAY), '$200.00 until Jan 15, then $225.00');
    for (const page of ['app/[orgSlug]/events/[eventSlug]/page.tsx', 'app/[orgSlug]/events/[eventSlug]/sign-up/page.tsx']) {
      const src = readSource(page);
      assert.match(src, /const priceDay = tournamentToday\(\); \/\/ tz-default: enforced by club_camp_signup_place \(mig 666\) until Stage 3b/, page);
      assert.match(readCode(page), /sessionPricePublic\([a-z]+, camp\.settings, priceDay, camp\.sessions\)|priceDay=\{priceDay\}/, page);
    }
    assert.match(readCode('components/public/ClubEventPageView.tsx'), /sessionPricePublic\(x, camp\.settings, priceDay, camp\.sessions\)/);
  });
  it('each database-mirrored rule names the function that enforces it, at its live migration', () => {
    const src = readSource('lib/club-event-signup.ts');
    for (const [fn, mig] of [['club_event_starts_at', 569], ['club_event_family_until', 569], ['club_event_signups_close_at', 569], ['club_event_signup_sweep', 644]] as const) {
      assert.match(src, new RegExp(`tz-default: enforced by ${fn} \\(mig ${mig}\\) until Stage 3b`), fn);
    }
  });
});

describe('2D: every event page reads "ended" from the event read (guards)', () => {
  const EVENT = 'app/[orgSlug]/events/[eventSlug]';
  const API = 'app/api/public/events/[orgSlug]/[eventSlug]';
  it('the event page, its title and its card decide "ended" on found.today, never on a fresh Toronto clock', () => {
    const page = readCode(`${EVENT}/page.tsx`);
    assert.match(page, /publicEventState\(found\.event, found\.today\)/, 'the title');
    assert.match(page, /const \{ org, event, today \} = found;\s*const state = publicEventState\(event, today\);/, 'the page');
    const card = readCode(`${EVENT}/opengraph-image.tsx`);
    assert.match(card, /const \{ org, event: e, today \} = found;/);
    assert.match(card, /publicEventState\(e, today\)/);
    assert.doesNotMatch(card, /tournamentToday/);
  });
  it('the read computes the day in the club\'s zone, once', () => {
    const code = readCode('lib/club-event-public-server.ts');
    assert.match(code, /today: tournamentToday\(undefined, orgTimeZone\(org\)\)/);
    assert.equal(code.match(/tournamentToday\(/g)?.length, 1);
  });
  it('the sponsor invoice\'s issue day stays Toronto, named, on the page view and the route', () => {
    const reason = /tournamentToday\(\), \/\/ tz-default: the invoice's issue day, shared with the club's Send invoice \(Stage 4\) and club_sponsor_card_\* \(Stage 3b\)/;
    assert.match(readSource('lib/sponsor-deal-view.ts'), reason, 'the figures\' day the route checks the total against');
    assert.match(readSource('app/api/public/sponsorship/[token]/route.ts'), /const issuedOn = tournamentToday\(\); \/\/ tz-default: the invoice's issue day, shared with the club's Send invoice \(Stage 4\) and club_sponsor_card_\* \(Stage 3b\)/);
  });
  it('the family\'s money days and request days are left on Toronto by name (2D2 and Stage 4), never silently', () => {
    const mine = readSource('components/public/YourEventSignup.tsx');
    assert.equal(mine.match(/tz-default: 2D2, a money day the receipt and emails also state \(moves with Stage 3\)/g)?.length, 6);
    assert.equal(mine.match(/tz-default: Stage 4, the club's request card shows this same day/g)?.length, 2);
    assert.match(readSource('components/public/PayBlock.tsx'), /const clubDay = [^\n]*formatRecordDay\(iso\)[^\n]*tz-default: 2D2/);
    assert.match(readSource('components/public/SponsorDealContent.tsx'), /tz-default: 2D2, the card payment's day and clock/);
  });
  it('the converted list holds every 2D file', () => {
    const list = JSON.parse(readSource('scripts/.org-time-zone-converted.json')).files as string[];
    for (const f of ['app/[orgSlug]/events/page.tsx', `${EVENT}/page.tsx`, `${EVENT}/sign-up/page.tsx`, `${EVENT}/your-sign-up/[token]/page.tsx`, `${EVENT}/opengraph-image.tsx`,
      'app/[orgSlug]/sponsorship/[token]/page.tsx', 'app/[orgSlug]/[tournamentSlug]/pay/[token]/page.tsx',
      'app/api/public/sponsorship/[token]/route.ts', 'app/api/public/sponsorship/[token]/logo/route.ts', 'app/api/public/sponsorship/[token]/pay/route.ts',
      `${API}/email-my-link/route.ts`, `${API}/sign-up/route.ts`, `${API}/your-sign-up/[token]/route.ts`, `${API}/your-sign-up/[token]/receipt/route.ts`,
      'app/api/pay/team/[token]/route.ts', 'app/api/pay/team/[token]/status/route.ts', 'app/api/pay/league/[token]/route.ts', 'app/api/pay/league/[token]/status/route.ts',
      'components/public/YourEventSignup.tsx', 'components/public/PayBlock.tsx', 'components/public/SponsorDealContent.tsx',
      'components/public/TeamPayContent.tsx', 'components/public/LeaguePayBlock.tsx', 'components/public/ClubEventPageView.tsx',
      'lib/club-event-public-server.ts', 'lib/club-event-signup.ts', 'lib/club-event-camp.ts', 'lib/sponsor-deal-view.ts', 'lib/club-sponsorship-deals.ts']) {
      assert.ok(list.includes(f), f);
    }
  });
});
