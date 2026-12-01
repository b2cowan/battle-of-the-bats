/**
 * THE PAID EVENTS SWITCH (owner ruling 2026-11-30, Board Ready Stage 5 Part 4 — lib/paid-events-open.ts): paid events have their
 * own switch, separate from Events, CLOSED off the local dev server and opened by ONE reviewed commit in Part 4 Session 5 (no
 * date clause). This test holds:
 *   1. the rule — the constant off, open only where Events is open AND on next dev against the dev database (or a test seam);
 *   2. the BEHAVIOUR while closed — it deliberately does not import `_paid-events-open-for-test.ts`, so it sees the closed product
 *      (and, unlike the Events guard, it never skips: closed is the only state it proves);
 *   3. the SOURCE — every paid door still asks the one question, so a new door that bypasses it fails the build; and the
 *      database's own hold (a priced event refuses the six-argument sign-up) and the books heading (never seeded).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PAID_EVENTS_OPEN, paidEventsOpen } from '../../lib/paid-events-open.ts';
import { signupBox } from '../../lib/club-event-signup.ts';
import { refundCardShows, refundSourceShows, refundSourcesShown, refundWordsFor } from '../../lib/refund-words.ts';
import { FREE_EVENT } from '../../lib/club-event-price.ts';
import { NO_SIGNUP, type ClubEvent } from '../../lib/club-events.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});

describe('the paid events switch is one constant, off, with no date, and opens only where Events does', () => {
  it('is exported as a boolean, off, and read through paidEventsOpen()', () => {
    assert.equal(PAID_EVENTS_OPEN, false, 'paid events open by one reviewed commit in Part 4 Session 5');
    assert.match(read('lib/paid-events-open.ts'), /export const PAID_EVENTS_OPEN: boolean = false;/);
    assert.match(read('lib/paid-events-open.ts'), /2026-11-30/, 'the comment names the ruling');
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
  it('is closed here (the unit runner is neither next dev nor a test that set the seam)', () => {
    assert.equal(paidEventsOpen(), false);
  });
});

describe('while closed, a priced event refuses sign-up and never falls back to free', () => {
  const event: ClubEvent = {
    id: 'e1', name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
    startTime: '18:00', endTime: null, venueId: 'v1', location: 'Hall', locationAddress: null, shownTo: 'everyone', about: null,
    cancelledAt: null, signup: { ...NO_SIGNUP, on: true, spots: 120 },
    paid: { ...FREE_EVENT, kind: 'adult_child', adultCents: 4000, childCents: 1500, howToPay: 'E-transfer' },
  };
  it('the box reads closed, never open', () => {
    assert.deepEqual(signupBox(event, 0, '2027-06-01T12:00:00.000Z', false, 'closed'), { kind: 'closed', onDay: null });
  });
  it('the server asks the switch before it reads a price (the box, the press, the list)', () => {
    const money = code('lib/club-event-money-server.ts');
    assert.match(money, /if \(!paidEventsOpen\(\)\) return 'closed';/);
    const signup = code('lib/club-event-signup-server.ts');
    assert.match(signup, /const terms = priced && paidEventsOpen\(\) \? await readPublicPaidTerms\(org\.id, event\) : null;/);
    assert.match(signup, /if \(priced && !terms\) return \{ ok: false, status: 409, error: SW\.form\.nowClosed \};/);
    assert.match(signup, /const moneyOf = paidEventsOpen\(\) \? await readSignupMoney/);
  });
  it('the database holds it too: the six-argument place (older code, staging) refuses a priced event as closed', () => {
    const mig = read('supabase/migrations/578_a_club_event_takes_a_price_and_holds_spots.sql');
    assert.match(mig, /or \(v_event\.price_kind <> 'free' and p_paid is null\) then\s+raise exception using errcode = 'ES001'/);
    assert.match(mig, /return club_event_signup_place\(p_org, p_event, p_ref, p_contact, p_people, p_answers, null::jsonb\);/);
  });
});

describe('every paid door asks the one question (source holds)', () => {
  it('no paid route answers while closed', () => {
    // The refund policy route is NOT here since refund wording per source (owner 2026-11-30): the Settings card holds every
    // source's words and answers where the card shows; its club events row and words stay closed (the next test).
    for (const r of ['app/api/admin/events/paid-setup/route.ts', 'app/api/admin/org-settings/gst-hst/route.ts']) {
      assert.match(code(r), /if \(!paidEventsOpen\(\)\) return /, r);
    }
    assert.match(code('app/api/admin/events/[eventId]/signups/[signupId]/route.ts'), /if \(money && !paidEventsOpen\(\)\) return /);
  });
  it('the Club events refund row and words stay closed: not shown, not saved, not used', () => {
    for (const planId of ['league', 'club', 'club_large'] as const) {
      const org = { planId, subscriptionStatus: 'active' as const, enabledAddons: [] };
      assert.equal(refundCardShows(org), true, planId);
      assert.equal(refundSourceShows(org, 'event'), false, `${planId}: no Club events row`);
      assert.ok(!refundSourcesShown(org).includes('event'), planId);
      assert.equal(refundWordsFor(org, 'event', 'Club policy.', { event: 'Event words.' }), 'Club policy.', 'saved event words are not used');
    }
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
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /const pricing = paidOn && draft\.shownTo === 'everyone' && draft\.signupsOn;/);
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /const paidOn = paidEventsOpen\(\);/);
    // And only a save that carries the price section writes one (a window opened before the switch never turns a price Free).
    assert.match(code('lib/club-events-server.ts'), /const priceColumns = \(p: CheckedEventDraft\['paid'\], draft: ClubEventDraft\) => \(paidEventsOpen\(\) && typeof draft\.priceKind === 'string' \?/);
    const settings = code('components/admin/kit/club/SettingsKit.tsx');
    assert.match(settings, /paidEventsOpen\(\)/, 'the GST/HST card');
    assert.match(settings, /\{paid && <GstHstCard /);
  });
  it('no Mark received or undo door renders, and the treasurer gets no Settings row', () => {
    assert.match(code('components/admin/kit/club/events/WhosComing.tsx'), /const m = paidEventsOpen\(\) \? s\.money : null;/);
    assert.match(code('lib/admin-kit-nav.ts'), /role === 'treasurer' && paidEventsOpen\(\)/);
  });
  it('no club is offered the Club events books heading: it is never seeded, only made by a Mark received', () => {
    const mig = read('supabase/migrations/578_a_club_event_takes_a_price_and_holds_spots.sql');
    const outsideFunctions = mig.replace(/\$\$[\s\S]*?\$\$/g, '');
    assert.doesNotMatch(outsideFunctions, /insert into (public\.)?budget_(categories|items)/i);
    assert.match(mig, /select w\.category_id, w\.tickets_item_id into v_cat, v_item from club_event_money_word\(p_org\) w;/);
  });
  it('no paid help shows yet (Session 5 adds it, hidden by condition)', () => {
    assert.doesNotMatch(read('lib/help-content/org.tsx'), /Hold my spots|Mark received on an event|Club events heading/);
  });
});
