/**
 * Scheduling simplicity pass, Session B — a team's club time (rep home games rulings 1, 6, 7, 10–16 as changed by pass
 * asks 6–10; owner B1–B5 of 2026-12-08). The pure rules: what a save on the club's time writes, the team's own time under
 * Add Game (decided from the schedule's slots, with no permit at all), and the words the new windows say.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clubEventChange, ownTimeFor, type ClubTimeEventNow, type OwnTimeSlot } from '../../lib/club-time-event.ts';
import { CLUB_TIME_WORDS as W } from '../../lib/club-time-coach-words.ts';
import { CLUB_OWNED_API_FIELDS } from '../../lib/club-slot-event.ts';
import { readCode } from './_source-code.ts';

const NOW = Date.parse('2027-01-10T12:00:00Z');
const practice: ClubTimeEventNow = {
  eventType: 'practice', status: 'scheduled', opponent: null, homeAway: null, isScrimmage: false,
  teamScore: null, opponentScore: null, result: null, startsAt: '2027-01-20T23:00:00Z',
};
const game: ClubTimeEventNow = { ...practice, eventType: 'league_game', opponent: 'Oakville Owls 15U', homeAway: 'home' };

describe('a save on the club’s time (clubEventChange)', () => {
  it('a practice becomes the team’s HOME game, named for its opponent, and families are told (rulings 6, 14)', () => {
    const c = clubEventChange(practice, { eventType: 'league_game', opponent: 'Oakville Owls 15U', homeAway: 'away' }, NOW);
    assert.ok(c.ok);
    assert.equal(c.fields.eventType, 'league_game');
    assert.equal(c.fields.homeAway, 'home', 'the side is never the coach’s: the drawing reads Home');
    assert.equal(c.fields.name, 'vs Oakville Owls 15U');
    assert.equal(c.becomesGame, true);
    assert.equal(c.notice, 'now_game');
  });
  it('a past practice can become a game and nobody is told (ruling 16)', () => {
    const c = clubEventChange({ ...practice, startsAt: '2027-01-01T23:00:00Z' }, { eventType: 'league_game', opponent: 'X' }, NOW);
    assert.ok(c.ok);
    assert.equal(c.notice, null);
  });
  it('turning back clears the game’s fields and is told; it is refused once a score is saved (ruling 13)', () => {
    const back = clubEventChange(game, { eventType: 'practice' }, NOW);
    assert.ok(back.ok);
    assert.deepEqual(back.fields, { eventType: 'practice', name: 'Practice', opponent: null, homeAway: null, isScrimmage: false });
    assert.equal(back.turnsBack, true);
    assert.equal(back.notice, 'now_practice');
    const scored = clubEventChange({ ...game, teamScore: 3, opponentScore: 1 }, { eventType: 'practice' }, NOW);
    assert.equal(scored.ok, false);
    assert.ok(!scored.ok && scored.code === 'has_score' && scored.status === 409);
  });
  // ⚖ Changed 2026-12-11 (owner, Scheduling simplicity pass §6b: "never for … opponent"): a new opponent alone is no longer
  // told. Until then this read "a new opponent on a game is told".
  it('a new opponent on a game is written and tells no one; the same one is not either', () => {
    const c = clubEventChange(game, { eventType: 'league_game', opponent: 'Guelph Royals 15U' }, NOW);
    assert.ok(c.ok && c.notice === null && c.fields.name === 'vs Guelph Royals 15U');
    const same = clubEventChange(game, { eventType: 'league_game', opponent: 'Oakville Owls 15U' }, NOW);
    assert.ok(same.ok && same.notice === null);
  });
  it('a practice never carries game fields: refused, never dropped', () => {
    const c = clubEventChange(practice, { opponent: 'X' }, NOW);
    assert.ok(!c.ok && c.code === 'practice_game_fields');
  });
  it('only a practice or a home game; Cancel and Put it back are status (ruling 11, pass ask 6)', () => {
    const bad = clubEventChange(practice, { eventType: 'tournament_game' }, NOW);
    assert.ok(!bad.ok && bad.code === 'bad_type');
    const off = clubEventChange(practice, { status: 'cancelled' }, NOW);
    assert.ok(off.ok && off.fields.status === 'cancelled' && off.notice === null);
  });
  it('the club keeps when and where: no status or game field is club-owned any more', () => {
    for (const f of ['status', 'opponent', 'homeAway', 'isScrimmage', 'teamScore', 'opponentScore', 'result']) {
      assert.ok(!(CLUB_OWNED_API_FIELDS as readonly string[]).includes(f), f);
    }
  });
});

describe('Add Game on the team’s own club time (ruling 14) — from the slots, with or without a permit', () => {
  const slot = (o: Partial<OwnTimeSlot>): OwnTimeSlot => ({
    slotId: 's1', eventId: 'e1', venueId: 'v1', facilityId: 'f1',
    startMs: Date.parse('2027-01-20T23:00:00Z'), endMs: Date.parse('2027-01-21T00:30:00Z'), ...o,
  });
  const at = (start: string, end: string | null) => ({ venueId: 'v1', facilityId: 'f1', startMs: Date.parse(start), endMs: end ? Date.parse(end) : null });
  it('a game inside the slot is the team’s own time (no permit is read)', () => {
    assert.equal(ownTimeFor(at('2027-01-20T23:00:00Z', '2027-01-21T00:30:00Z'), [slot({})])?.eventId, 'e1');
    assert.equal(ownTimeFor(at('2027-01-20T23:30:00Z', null), [slot({})])?.eventId, 'e1', 'no end: its start');
  });
  it('running past the slot, another field, or another place is an ordinary add', () => {
    assert.equal(ownTimeFor(at('2027-01-20T23:30:00Z', '2027-01-21T01:00:00Z'), [slot({})]), null);
    assert.equal(ownTimeFor({ ...at('2027-01-20T23:00:00Z', null), facilityId: 'f2' }, [slot({})]), null);
    assert.equal(ownTimeFor({ ...at('2027-01-20T23:00:00Z', null), venueId: 'v2' }, [slot({})]), null);
    assert.equal(ownTimeFor(at('2027-01-21T00:30:00Z', null), [slot({})]), null, 'starting at the slot’s end is outside it');
  });
  it('the route converts, never double-books: it reads the slots and asks for the practice it names', () => {
    const route = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts');
    assert.match(route, /startUtc && where\.fields\.orgVenueId \? readOwnTime\(/);
    assert.match(route, /const change = clubEventChange\(\{[\s\S]*?\{ eventType: 'league_game', opponent, isScrimmage \}/, 'the pencil’s own rule, never a second copy');
    assert.match(route, /body\.ownTimeEventId !== own\.eventId\)[\s\S]*?code: 'own_time'/);
    assert.ok(route.indexOf('readOwnTime(') < route.indexOf('const event = await createRepTeamEvent({'), 'before the insert');
    const server = readCode('lib/club-time-event-server.ts');
    assert.doesNotMatch(server.slice(server.indexOf('export async function readOwnTime')), /permit/i, 'never the permit answer');
  });
});

describe('who is told, and what a series sweeps (rulings 6, 7, 12, 16)', () => {
  // ⚖ Changed 2026-12-11 (owner, §6b): the new-opponent notice is gone ("never for … opponent"); two notices remain.
  it('the two club-time family notices exist; the way back names no opponent; no new-opponent notice', () => {
    const notify = readCode('lib/family-notify.ts');
    for (const k of ['now_game', 'now_practice']) assert.match(notify, new RegExp(`if \\(kind === '${k}'\\)`), k);
    assert.doesNotMatch(notify, /opponent_change/, 'a new opponent alone tells no one');
    assert.doesNotMatch(notify, /is now \$\{opponent\}/);
    const back = notify.slice(notify.indexOf("if (kind === 'now_practice')"), notify.indexOf("if (kind === 'reinstated')"));
    assert.doesNotMatch(back, /opponent/, 'a practice again names no opponent');
  });
  // ⚖ Changed 2026-12-11 (owner, §6b): the PATCH decides from the one "real change" rule on the event before and after
  // (`realChange`, which also reads what is on the club's time), and only when the coach left the tick on. It used to take
  // `clubChange.notice` as the last rung.
  it('the PATCH tells families through the one notice (its own visibility gate), and only what realChange says', () => {
    const patch = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts');
    assert.match(patch, /const familyUpdateKind = realChange\(event, updated, Date\.now\(\)\);/);
    assert.match(patch, /if \(shouldTellFamilies\(familyUpdateKind, body\)\) \{\s*await notifyFamiliesOfGameUpdate\(\{\s*eventId,\s*kind: familyUpdateKind,/);
  });
  it('a series hand-back from a practice never sweeps a game along; from a game, only that game', () => {
    const coach = readCode('lib/club-schedule-coach.ts');
    assert.match(coach, /\(event\.eventType === 'practice' \? p\.event_type === 'practice' : p\.id === event\.id\)/);
  });
  it('B5: a change to a game withdraws or declines what waits, after the write; a waiting money ask needs money access', () => {
    const patch = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts');
    // One step for the pencil and Add Game alike (`waitingForGame`), the money access its own route asks.
    const add = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts');
    for (const route of [patch, add]) {
      assert.match(route, /await waitingForGame\([^)]*canWriteMoney\(assignment\.capabilities\)\);\s*if \(waiting === 'ask_waits' \|\| waiting === 'money_waits'\)/);
    }
    // /review 2026-12-08: an open offer that moves money waits for the money access too, as its own window does.
    assert.match(readCode('lib/club-time-event-server.ts'), /if \(canMoney\) return waiting;[\s\S]*?return waiting\.handBackId \? 'ask_waits' : waiting\.moneyMoves \? 'money_waits' : waiting;/);
    assert.ok(patch.indexOf('await updateRepTeamEvent(eventId, fields)') < patch.indexOf('await endWaitingOnEvent('), 'the write first');
    assert.ok(add.indexOf('const game = await updateRepTeamEvent(') < add.indexOf('endWaitingOnEvent({'), 'the write first');
  });
});

describe('the words (hub tab 5; B2, B4, B5; ask 8)', () => {
  it('B2: the pass-on door names only what is inside', () => {
    assert.equal(W.passOn({ trade: true, give: true }), 'Trade, give or hand back');
    assert.equal(W.passOn({ trade: true, give: false }), 'Trade or hand back');
    assert.equal(W.passOn({ trade: false, give: true }), 'Give or hand back');
    assert.equal(W.passOn({ trade: false, give: false }), 'Hand back this practice');
  });
  it('ask 8: every foot counts connected families and never promises delivery', () => {
    const f = (o: Partial<Parameters<typeof W.formFoot>[0]>) => W.formFoot({ reached: 14, becomes: 'game', past: false, tell: true, endsWaiting: false, ...o });
    assert.equal(f({}), '14 connected families are notified that it’s now a home game.');
    assert.equal(f({ reached: 1, becomes: 'practice' }), '1 connected family is notified that it’s a practice again.');
    assert.equal(f({ reached: null }), 'This team’s schedule isn’t open to families, so no one is notified.');
    assert.equal(f({ past: true }), 'No family is notified about a date that has passed.');
    // ⚖ Changed 2026-12-11 (owner, §6b call 4): a save with no real change says no one is told (it used to say nothing).
    assert.equal(f({ becomes: null }), 'No one is notified.');
    // §6b: the tick off says so; /legal 2026-12-11: never "no one" where an ending request tells the other team or the club.
    assert.equal(f({ tell: false }), 'No one is notified.');
    assert.equal(f({ tell: false, endsWaiting: true }), 'No family is notified.');
    // /review 2026-12-11: a closed schedule or no connected family still says "no family" where an ending request tells the
    // other team or the club; and an UNREAD count (the family count failed to load) drops the notice, never "closed".
    assert.equal(f({ reached: null, endsWaiting: true }), 'This team’s schedule isn’t open to families, so no family is notified.');
    assert.equal(f({ reached: 0, endsWaiting: true }), 'No family is connected yet, so no family is notified.');
    assert.equal(W.ownCancelBody(undefined), 'It stays on the schedule, marked Cancelled.');
    assert.equal(W.cancelBody(undefined, 'Lions 13U'), 'Lions 13U keeps the time.');
    assert.equal(W.putBackBody(undefined, 'practice'), 'It comes off Cancelled.');
    assert.equal(W.cancelBody(14, '15U AAA'), '14 connected families are notified that it’s off. 15U AAA keeps the time.');
    for (const s of [f({ reached: 3 }) ?? '', W.cancelBody(3, 'X'), W.putBackBody(3, 'game')]) {
      assert.doesNotMatch(s, /will (receive|get)|delivered/);
    }
  });
  it('B5: what ends with a change to a game is said before the save', () => {
    assert.equal(W.endsOnChange({ offered: false, asked: false, handBack: false, give: false }), null);
    assert.equal(W.endsOnChange({ offered: true, asked: false, handBack: true, give: true }),
      'A game can’t be traded or given, so your offer to give this practice is withdrawn and your request to hand it back is withdrawn.');
    assert.equal(W.endsOnChange({ offered: false, asked: true, handBack: false, give: false }),
      'A game can’t be traded or given, so another team’s offer for it is declined.');
  });
  it('only someone who can open Permits reads the word "permit": none of these says it', () => {
    const all = JSON.stringify(W, (_k, v) => (typeof v === 'function' ? v.toString() : v));
    assert.doesNotMatch(all, /permit/i);
  });
});

describe('/review 2026-12-08: what is told about a club time that is off, and a cleared opponent', () => {
  const NOW = Date.parse('2027-01-01T12:00:00Z');
  const base = { eventType: 'league_game', status: 'scheduled', opponent: 'Oakville Owls 15U', homeAway: 'home', isScrimmage: false,
    teamScore: null, opponentScore: null, result: null, startsAt: '2027-02-07T15:00:00Z' };
  it('a cancelled practice made a game tells nobody', () => {
    const r = clubEventChange({ ...base, eventType: 'practice', opponent: null, homeAway: null, status: 'cancelled' }, { eventType: 'league_game', opponent: 'Owls' }, NOW);
    assert.ok(r.ok && r.notice === null);
  });
  // ⚖ Changed 2026-12-11 (owner, §6b "never for … opponent"): a new opponent tells nobody either (it used to be told).
  it('a cleared opponent tells nobody; nor does a new one', () => {
    const cleared = clubEventChange(base, { opponent: '' }, NOW);
    assert.ok(cleared.ok && cleared.notice === null);
    const changed = clubEventChange(base, { opponent: 'Milton Bats' }, NOW);
    assert.ok(changed.ok && changed.notice === null);
  });
  it('a practice has no side', () => {
    const r = clubEventChange({ ...base, eventType: 'practice', opponent: null, homeAway: null }, { homeAway: 'away' }, NOW);
    assert.ok(!r.ok && r.code === 'practice_game_fields');
  });
});

describe('/marketing 2026-12-08: a family notice’s clock reads “p.m.”', () => {
  it('formatInOrgZone prints the house clock for a time alone', async () => {
    const { formatInOrgZone } = await import('../../lib/timezone.ts');
    assert.equal(formatInOrgZone('2027-04-15T22:00:00Z', { hour: 'numeric', minute: '2-digit' }), '6:00 p.m.');
  });
});

// The gaps follow-up (owner 2026-12-09): five things the §646 close left alone, each now said or held.
describe('the Session B gaps follow-up', () => {
  it('a hand-back ask that reaches several dates says it withdraws all of them', async () => {
    const { HAND_BACK_WORDS: H } = await import('../../lib/club-hand-back-words.ts');
    assert.equal(H.withdrawWhat(1), 'The practice stays yours, and the club no longer sees the ask. You can ask again.');
    assert.equal(H.withdrawWhat(3), 'All 3 practices in this ask stay yours, and the club no longer sees the ask. You can ask again.');
    assert.match(H.withdrawWhat(2, true), /^All 2 practices in this ask stay handed back/);
  });
  it('Add Game on the team’s own time reads Home and never offers Away; the save already makes it the home game', () => {
    const form = readCode('components/coaches/ScheduleEventForm.tsx');
    assert.match(form, /value=\{ownTimeEventId \? 'home' : form\.homeAway\} disabled=\{!!ownTimeEventId\}/);
    assert.match(form, /ownTimeEventId \? CLUB_TIME_WORDS\.ownTimeHome/);
    assert.equal(W.ownTimeHome, 'A game on your club time is always a home game.');
  });
  it('Add Game onto shared time warns, in the pencil’s own sentence, from the names the check returns', () => {
    const form = readCode('components/coaches/ScheduleEventForm.tsx');
    assert.match(form, /ownTime\.sharedWith\.length > 0 && <WhereLine tone="warn" rest=\{CLUB_TIME_WORDS\.sharedWarning\(ownTime\.sharedWith\)\}/);
    const route = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes/route.ts');
    assert.match(route, /ownTimeSharedWith: ownOne\.sharedWith/);
    const server = readCode('lib/club-time-event-server.ts');
    assert.match(server, /from\('rep_teams'\)\.select\('id, name'\)\.eq\('org_id', orgId\)/, 'the other teams’ names, this club’s only');
    assert.equal(W.sharedWarning(['13U AAA']), '13U AAA also has this time. A home game here shares the field with their practice.');
  });
  it('a second press of the turn-back is answered with the practice and tells nobody again', () => {
    const server = readCode('lib/club-time-event-server.ts');
    assert.match(server, /Promise<'turned' \| 'already' \| 'score'>/);
    assert.match(server, /=== 'practice' \? 'already' : 'score'/);
    const patch = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts');
    assert.match(patch, /if \(turned === 'score'\) return NextResponse\.json\(\{ error: CLUB_TIME_EVENT_REFUSALS\.hasScore/);
    const already = patch.slice(patch.indexOf("if (turned === 'already')"), patch.indexOf('const updated = Object.keys(fields)'));
    assert.match(already, /return NextResponse\.json\(\{ event: \(await getRepTeamEventById\(eventId\)\) \?\? event/);
    assert.doesNotMatch(already, /notifyFamiliesOfGameUpdate/, 'the first press told the families');
  });
  it('a weekly game series says which dates sit on the team’s own time, and still saves (never refuses)', () => {
    assert.equal(W.seriesOnOwnTime(1, '15U AAA'), '1 of these dates is on 15U AAA’s club time, where a game would sit beside the practice as a second booking. To turn a practice into the game instead, open it and tap Make it a home game.');
    assert.match(W.seriesOnOwnTime(4, '15U AAA'), /^4 of these dates are on /);
    const form = readCode('components/coaches/ScheduleEventForm.tsx');
    assert.match(form, /keptOnly\(check\.ownTimeDates\)\.filter\(Boolean\)\.length/, 'a removed date is nothing to warn about');
    assert.match(form, /<WhereLine tone="warn" rest=\{CLUB_TIME_WORDS\.seriesOnOwnTime\(seriesOnOwn/);
    const route = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes/route.ts');
    assert.match(route, /ownTimeDates: ownSeries/);
    const server = readCode('lib/club-time-event-server.ts');
    assert.match(server, /export async function readOwnTimes\(/, 'one read for every date, not one per date');
  });
  it('review 2026-12-09: a one-date series is still a series; the names never fail the save; the 409 carries them; a long run is paged', () => {
    const route = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes/route.ts');
    assert.match(route, /const ownSeries = ownAll\?\.some\(Boolean\) \? occurrences\.map/, 'not only for more than one date');
    const server = readCode('lib/club-time-event-server.ts');
    assert.match(server, /could not be read \(the warning is left out\)/);
    assert.match(server, /fetchAllIn<\{ id: string; club_schedule_slot_id: string \}>\(held\.map/);
    assert.match(readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts'), /code: 'own_time', ownTimeEventId: own\.eventId, ownTimeSharedWith: own\.sharedWith/);
    const form = readCode('components/coaches/ScheduleEventForm.tsx');
    assert.match(form, /const sideShown = ownTimeEventId \? 'home' : form\.homeAway;/);
    assert.match(form, /deriveGameName\(form\.eventType, form\.opponent \|\| 'opponent', sideShown\)/, 'the name preview says what saves');
  });
});
