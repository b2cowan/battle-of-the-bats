import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SPONSOR_PLACE_KINDS, parseSponsorInput, placeName, placesSaid, eventDates, type PlaceTargets } from '../../lib/club-sponsorships.ts';
import { resolvePlace, placeForPress } from '../../lib/club-sponsorship-offer-again.ts';
import { pageLabel } from '../../lib/club-sponsor-report.ts';
import { SPONSOR_LINK_WORDS } from '../../lib/sponsor-link-words.ts';
import { parseSponsorNote, SPONSOR_COUNT_SURFACES, surfaceHasTarget } from '../../lib/club-sponsor-counting.ts';
import { endsOnAfterPick, endsOnAfterPlacePick, eventIdOfKey, placeOptions } from '../../components/admin/kit/club/sponsorships/places.ts';
import { readCode, readSource } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A SPONSOR ON AN EVENT (Club Website Enhancements Stage 5, Session 5D; ask S13 ruled 2026-12-03; migration 595).
 * The event is a fifth kind of place. These hold: the kind is accepted end to end, the club check refuses another club's
 * event, a deal on an event is not read as gone, the counting surface is allowed, and the logo that fails to load falls
 * back to the sponsor's name. The page half (who sends) is club-sponsor-counting-pages-guard.test.ts.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const E1 = '0b1c2d3e-4f50-4617-8899-aabbccddeeff';
const E2 = '1b1c2d3e-4f50-4617-8899-aabbccddeeff';
const E3 = '2b1c2d3e-4f50-4617-8899-aabbccddeeff';
const TARGETS: PlaceTargets = {
  divisions: [], teams: [], tournaments: [],
  events: [
    { id: E1, name: 'Year-end banquet', live: true, startsOn: '2028-06-09', endsOn: '2028-06-09' },
    { id: E2, name: 'Last year’s banquet', live: false, startsOn: '2027-06-10', endsOn: '2027-06-10' },
    { id: E3, name: 'Rained-out picnic', live: false, cancelled: true, startsOn: '2028-07-01', endsOn: '2028-07-01' },
  ],
};

describe('the event is a place', () => {
  it('is one of the five kinds, and a sponsor saved with one is accepted', () => {
    assert.ok(SPONSOR_PLACE_KINDS.includes('event'));
    const parsed = parseSponsorInput({ name: 'Miller Foods', places: [{ kind: 'event', targetId: E1, endsOn: null }] } as never);
    assert.ok(!('errors' in parsed) || !Object.keys((parsed as { errors?: object }).errors ?? {}).length, 'no error for an event place');
  });
  it('is named by its own name, or "An event" when it has gone', () => {
    assert.equal(placeName({ kind: 'event', targetId: E1 }, TARGETS), 'Year-end banquet');
    assert.equal(placeName({ kind: 'event', targetId: 'gone' }, TARGETS), 'An event');
  });
  it('says so when an event is over or cancelled, as a finished tournament does', () => {
    assert.equal(placeName({ kind: 'event', targetId: E2 }, TARGETS), 'Last year’s banquet, ended');
    assert.equal(placeName({ kind: 'event', targetId: E3 }, TARGETS), 'Rained-out picnic, cancelled');
    assert.equal(placeOptions(TARGETS, [`event:${E3}`]).events.find(o => o.key === `event:${E3}`)?.name, 'Rained-out picnic, cancelled');
    // Two places: the ended one goes second, so its tail can't read as a third item.
    assert.equal(placesSaid(['Last year’s banquet, ended', 'U9 division']), 'U9 division and Last year’s banquet, ended');
  });
  it('is picked from the live events only, with its dates on the grey line', () => {
    const o = placeOptions(TARGETS);
    assert.deepEqual(o.events.map(x => x.key), [`event:${E1}`]);
    assert.equal(o.events[0].sub, eventDates(TARGETS.events[0]));
    // A place a sponsor already has stays pickable (the same rule as a finished tournament).
    assert.deepEqual(placeOptions(TARGETS, [`event:${E2}`]).events.map(x => x.key), [`event:${E1}`, `event:${E2}`]);
  });
  it('picking an event fills in its last day, never over a day the club typed (walk §622 call 5)', () => {
    const t = { events: [...TARGETS.events, { id: 'e4', name: 'Fall social', live: true, startsOn: '2028-09-01', endsOn: '2028-09-02' }] };
    assert.equal(endsOnAfterPick(t, null, E1, ''), '2028-06-09', 'an empty day takes the event’s');
    assert.equal(endsOnAfterPick(t, E1, 'e4', '2028-06-09'), '2028-09-02', 'the day the last pick put there follows the new pick');
    assert.equal(endsOnAfterPick(t, E1, 'e4', '2029-01-01'), '2029-01-01', 'a day the club typed stays');
    assert.equal(endsOnAfterPick(t, E1, null, '2028-06-09'), '', 'moving off an event clears the day it filled in');
    assert.equal(endsOnAfterPick(t, null, null, ''), '', 'a place that is not an event fills nothing');
    assert.equal(endsOnAfterPick(t, null, E1, '2027-12-31'), '2027-12-31', 'a package’s own last day stays');
    assert.equal(eventIdOfKey(`event:${E1}`), E1);
    assert.equal(eventIdOfKey('club'), null);
    assert.equal(eventIdOfKey('division:d1'), null);
  });
  it('a deal on an event picks among the live events only (server-only, so read as source)', () => {
    // Each of a deal's places (several since mig 599): a NEW place must be live; one the deal already holds may stay.
    const actions = readCode('lib/club-sponsorship-deals.ts');
    assert.match(actions, /p\.kind === 'event' \? targets\.events : targets\.tournaments/);
    assert.match(actions, /const kept = !!hit && held\.some\(h => h\.kind === p\.kind && h\.targetId === hit\.id\);/);
    assert.match(actions, /if \(!hit \|\| \(!hit\.live && !kept\)\) return \{ ok: false, index \};/, 'an ended or cancelled event is not offered');
  });
  it('several places: an event fills Shows until only when EVERY place on the deal is an event (P3 A)', () => {
    const t = { events: [...TARGETS.events] };
    const both = [{ kind: 'event' as const, targetId: '' }, { kind: 'event' as const, targetId: '' }];
    assert.equal(endsOnAfterPlacePick(t, both, 0, E1, ''), '2028-06-09', 'every place an event: it fills in');
    assert.equal(endsOnAfterPlacePick(t, [{ kind: 'event', targetId: '' }], 0, E1, ''), '2028-06-09', 'one event place: as before');
    const mixed = [{ kind: 'club' as const, targetId: '' }, { kind: 'event' as const, targetId: '' }];
    assert.equal(endsOnAfterPlacePick(t, mixed, 1, E1, ''), '', 'a home-page place never ends with a one-day event');
    assert.equal(endsOnAfterPlacePick(t, mixed, 1, E1, '2028-08-31'), '2028-08-31', 'nor is the package’s day moved');
    assert.equal(endsOnAfterPlacePick(t, [{ kind: 'event', targetId: E1 }, { kind: 'event', targetId: '' }], 1, E1, '2029-01-01'), '2029-01-01', 'a typed day stays');
  });
  it('Offer again waits when no event is live and never picks one for the club', () => {
    const none = resolvePlace({ placeKind: 'event', targetId: E2, targetName: 'Last year’s banquet' }, 'event', { ...TARGETS, events: [TARGETS.events[1]] });
    assert.equal(none.status, 'wait');
    const some = resolvePlace({ placeKind: 'event', targetId: E2, targetName: 'Last year’s banquet' }, 'event', TARGETS);
    assert.equal(some.status, 'pick');
    if (some.status === 'pick') {
      assert.equal(some.chosen, null);
      assert.deepEqual(some.choices.map(c => c.id), [E1]);
      assert.deepEqual(placeForPress(some, E1), { targetId: E1, targetName: 'Year-end banquet' });
    }
  });
  it('the package bullet says the event\'s own page', () => {
    assert.equal(SPONSOR_LINK_WORDS.logoBullet('event', 'Year-end banquet'), 'Your logo on the Year-end banquet page on our website');
    assert.match(SPONSOR_LINK_WORDS.logoBullet('event', null), /event/);
  });
});

describe('the event is a counted page', () => {
  it('the surface is allowed, needs a target, and the report names the page', () => {
    assert.ok(SPONSOR_COUNT_SURFACES.includes('event'));
    assert.equal(surfaceHasTarget('event'), true);
    assert.deepEqual(parseSponsorNote(JSON.stringify({ org: 'lynx', surface: 'event', kind: 'open', target: E1 })),
      { org: 'lynx', surface: 'event', kind: 'open', target: E1, sponsor: null });
    assert.equal(parseSponsorNote(JSON.stringify({ org: 'lynx', surface: 'event', kind: 'open' })), null);
    assert.equal(pageLabel({ surface: 'event', targetId: E1 }, TARGETS), 'Year-end banquet event page');
    assert.equal(pageLabel({ surface: 'event', targetId: 'gone' }, TARGETS), 'An event page since removed');
  });
  it('the counting route asks the club\'s Events page rule for it', () => {
    assert.match(readCode('app/api/public/sponsor-count/route.ts'), /event: 'events'/);
  });
});

describe('the club check (the tenant hole 5D closed)', () => {
  const server = readCode('lib/club-sponsorships-server.ts');
  // targetsFound answers which targets are the club's (mig 599: a deal's sync asks it per place); targetsBelong refuses any not found.
  const body = server.slice(server.indexOf('export async function targetsFound'), server.indexOf('export async function readPlaceTargets'));
  it('asks the events module, scoped to the club, and refuses a short count', () => {
    assert.match(body, /ids\('event'\)/);
    assert.match(body, /readEventNames\(orgId, events\)\.then\(m => \[\.\.\.m\.keys\(\)\]\)/);
    assert.match(body, /\.then\(ids => ids\.map\(id => targetKey\('event', id\)\)\)/);
    assert.match(body, /return places\.every\(p => !p\.targetId \|\| found\.has\(targetKey\(p\.kind, p\.targetId\)\)\);/, 'a target not found refuses the save');
    const events = readCode('lib/club-events-server.ts');
    const names = events.slice(events.indexOf('export async function readEventNames'));
    assert.match(names.slice(0, 500), /\.eq\('org_id', orgId\)/, 'another club\'s event never comes back');
  });
  it('both doors that save a place run it', () => {
    assert.match(readCode('app/api/admin/sponsorships/sponsors/route.ts'), /targetsBelong\(/);
    assert.match(readCode('app/api/admin/sponsorships/sponsors/[sponsorId]/route.ts'), /targetsBelong\(/);
  });
  it('a deal on an event is not read as gone', () => {
    // Every place of the deal through targetsFound (the event branch above, scoped to the club) — Session B moved the link here.
    const view = readCode('lib/sponsor-deal-view.ts');
    assert.match(view, /const found = await dealPlacesFound\(orgId, places\);/, 'the club\'s own events only');
    assert.doesNotMatch(readCode('lib/club-events-server.ts'), /eventExists/, 'no cross-club existence reader');
  });
  it('nothing outside the events module reads the events table (the Part 1 guard still holds)', () => {
    for (const f of ['lib/club-sponsorships-server.ts', 'lib/sponsor-deal-view.ts']) assert.doesNotMatch(readCode(f), /from\('club_events'\)/, f);
  });
});

describe('migration 595', () => {
  const SQL = readSource('supabase/migrations/595_a_sponsor_can_be_on_an_event.sql');
  it('widens the three place-kind CHECKs and the tally\'s surface, each by its live name', () => {
    for (const name of ['club_sponsor_places_kind_check', 'club_sponsorship_packages_place_kind_check', 'club_sponsor_deals_place_kind_check']) {
      assert.match(SQL, new RegExp(`drop constraint if exists ${name};`), name);
      assert.match(SQL, new RegExp(`add constraint ${name} check \\((place_)?kind in \\('club', 'division', 'team', 'tournament', 'event'\\)\\)`), name);
    }
    assert.match(SQL, /club_sponsor_counts_surface_check check \(surface in \('home', 'about', 'division', 'tournament', 'event'\)\)/);
  });
  it('counts an event only when it is the club\'s, shown to everyone, not cancelled and not over', () => {
    assert.match(SQL, /p_surface not in \('home', 'about', 'division', 'tournament', 'event'\)/);
    assert.match(SQL, /e\.org_id = p_org and e\.shown_to = 'everyone' and e\.cancelled_at is null and v_today <= e\.ends_on/);
    assert.match(SQL, /p\.kind = p_surface and p\.target_id = p_target/, 'who shows is that event\'s own places');
  });
  it('keeps 591\'s rule that a place shows through its last day (this function replaced 591\'s live body)', () => {
    assert.equal((SQL.match(/\(p\.ends_on is null or v_today <= p\.ends_on\)/g) ?? []).length, 4, 'home, about, division, tournament: placeShowing\'s rule in SQL');
  });
  it('a place goes with its event, and the sums (593) need nothing new', () => {
    assert.match(SQL, /create trigger club_sponsor_places_event_gone after delete on public\.club_events[\s\S]*club_sponsor_places_target_gone\('event'\)/);
    assert.doesNotMatch(SQL, /club_sponsor_count_totals/);
  });
  it('keeps the function private to the counting route', () => {
    assert.match(SQL, /revoke all on function public\.club_sponsor_count\(uuid, text, uuid, text, uuid, boolean\) from public, anon, authenticated;/);
    assert.match(SQL, /grant execute on function public\.club_sponsor_count\(uuid, text, uuid, text, uuid, boolean\) to service_role;/);
  });
});

describe('a logo that fails to load (5D)', () => {
  const logo = readCode('components/public/SponsorLogo.tsx');
  it('falls back to the sponsor\'s name, also when the image failed before React was listening', () => {
    assert.match(logo, /onError=\{\(\) => setFailed\(true\)\}/);
    assert.match(logo, /el\.complete && el\.naturalWidth === 0/);
    assert.match(logo, /if \(failed\) return alone \? <span>\{name\}<\/span> : null;/);
    assert.match(logo, /const alone = !boxClass;/);
  });
  it('every public sponsor logo goes through it, and the line is 14 px', () => {
    const sponsors = readCode('components/public/ClubSponsors.tsx');
    assert.doesNotMatch(sponsors, /<img /, 'no bare image left on a public sponsor tile');
    assert.equal((sponsors.match(/<SponsorLogo /g) ?? []).length, 3);
    assert.match(readSource('components/public/ClubSponsors.module.css'), /\.by \{[^}]*font: 600 0\.875rem\/1\.2/);
  });
});
