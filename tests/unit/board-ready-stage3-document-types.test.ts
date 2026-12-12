import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cleanNeededBy, expiryFrom, neededByChange, nameKey, orderKeys, peopleNeeding, personNeeds, readLasts, roleMatchesKey,
  GROUP_BOARD, GROUP_COACHES, SEAT_HEAD_COACH, SEAT_STAFF, SEAT_VOLUNTEER,
  type NeedPerson, type NeedRole,
} from '../../lib/club-document-types.ts';
import { peoplePersonId, peopleTabs } from '../../lib/admin-kit-nav.ts';
import { PEOPLE_WORDS } from '../../lib/club-people-words.ts';

/**
 * Board Ready Stage 3, Session 2: DOCUMENT TYPES (rulings 4 and 5). The rules are pure, so each is held without a database.
 */
const role = (o: Partial<NeedRole>): NeedRole => ({ source: 'member', seat: 'admin', roleNameId: null, live: true, ...o });
const person = (id: string, roles: NeedRole[], live = roles.some(r => r.live)): NeedPerson => ({ id, live, roles });

describe('who a document type is needed by (ruling 4)', () => {
  it('Every coach is every rep staff seat, invited or accepted, and every house-league coach; never a board seat', () => {
    assert.equal(roleMatchesKey(role({ source: 'rep_seat', seat: 'assistant_coach' }), GROUP_COACHES), true);
    assert.equal(roleMatchesKey(role({ source: 'rep_invite', seat: 'head_coach' }), GROUP_COACHES), true);
    assert.equal(roleMatchesKey(role({ source: 'league_coach', seat: 'league_coach' }), GROUP_COACHES), true);
    assert.equal(roleMatchesKey(role({ source: 'member', seat: 'admin' }), GROUP_COACHES), false);
    assert.equal(roleMatchesKey(role({ source: 'club', seat: null, roleNameId: 'n1' }), GROUP_COACHES), false);
  });

  it('Head coaches is the narrower choice: a rep head coach only', () => {
    assert.equal(roleMatchesKey(role({ source: 'rep_seat', seat: 'head_coach' }), SEAT_HEAD_COACH), true);
    assert.equal(roleMatchesKey(role({ source: 'rep_seat', seat: 'assistant_coach' }), SEAT_HEAD_COACH), false);
    assert.equal(roleMatchesKey(role({ source: 'league_coach', seat: 'league_coach' }), SEAT_HEAD_COACH), false);
  });

  it('The board is the five board seats; Staff and Volunteer are their own seats (ruling 15)', () => {
    for (const seat of ['owner', 'admin', 'league_admin', 'league_registrar', 'treasurer']) {
      assert.equal(roleMatchesKey(role({ seat }), GROUP_BOARD), true, seat);
    }
    assert.equal(roleMatchesKey(role({ seat: 'staff' }), GROUP_BOARD), false, 'a Staff seat is not the board');
    assert.equal(roleMatchesKey(role({ seat: 'staff' }), SEAT_STAFF), true);
    assert.equal(roleMatchesKey(role({ seat: 'official' }), SEAT_VOLUNTEER), true);
    assert.equal(roleMatchesKey(role({ seat: 'official' }), SEAT_STAFF), false);
    // A rep team's "staff" is not the Staff seat: only a member seat is.
    assert.equal(roleMatchesKey(role({ source: 'rep_seat', seat: 'staff' }), SEAT_STAFF), false);
  });

  it("a club's own role is named by its id, and only that role", () => {
    const bench = role({ source: 'club', seat: null, roleNameId: 'n1' });
    assert.equal(roleMatchesKey(bench, nameKey('n1')), true);
    assert.equal(roleMatchesKey(bench, nameKey('n2')), false);
    assert.equal(roleMatchesKey(role({ source: 'member', roleNameId: 'n1' }), nameKey('n1')), false, 'only a club role carries a name');
  });

  it('only a LIVE role is needed: a person not helping now is never Missing anything', () => {
    const ended = person('a', [role({ seat: 'admin', live: false })], false);
    assert.equal(personNeeds(ended, [GROUP_BOARD]), false);
    const mixed = person('b', [role({ seat: 'admin', live: false }), role({ source: 'league_coach', seat: 'league_coach' })]);
    assert.equal(personNeeds(mixed, [GROUP_BOARD]), false, 'the ended board seat does not count');
    assert.equal(personNeeds(mixed, [GROUP_COACHES]), true);
  });

  it('an empty Needed by is allowed and needs no one', () => {
    assert.deepEqual(peopleNeeding([person('a', [role({})])], []), []);
  });

  it('one person with three hats is counted once', () => {
    const jordan = person('j', [role({ seat: 'admin' }), role({ source: 'rep_seat', seat: 'head_coach' }), role({ source: 'league_coach', seat: 'league_coach' })]);
    assert.deepEqual(peopleNeeding([jordan, person('k', [role({ seat: 'staff' })])], [GROUP_BOARD, GROUP_COACHES]), ['j']);
  });
});

describe('what a Needed by change did (ruling 5)', () => {
  const people = [
    person('a', [role({ seat: 'admin' })]),
    person('b', [role({ source: 'rep_seat', seat: 'head_coach' })]),
    person('c', [role({ source: 'league_coach', seat: 'league_coach' })]),
  ];
  it('counts who newly needs it and who of them holds none', () => {
    const c = neededByChange(people, [GROUP_BOARD], [GROUP_BOARD, GROUP_COACHES], new Set(['b']));
    assert.deepEqual(c, { nowNeed: 3, newlyNeed: 2, newlyMissing: 1 });
  });
  it('taking a group away adds no one', () => {
    const c = neededByChange(people, [GROUP_BOARD, GROUP_COACHES], [GROUP_BOARD], new Set());
    assert.deepEqual(c, { nowNeed: 1, newlyNeed: 0, newlyMissing: 0 });
  });
});

describe('Lasts and the expiry it gives (ruling 5)', () => {
  it('reads whole months from 1 to 600 and nothing else', () => {
    assert.deepEqual(readLasts('36'), { ok: true, months: 36 });
    assert.deepEqual(readLasts(12), { ok: true, months: 12 });
    for (const bad of ['', '0', '601', '1.5', '-3', 'abc', null, undefined, 7.5, '1000']) assert.equal(readLasts(bad).ok, false, String(bad));
  });
  it('adds months to the received date, clamped to the last day of the month; never = no expiry', () => {
    assert.equal(expiryFrom('2026-03-03', 36), '2029-03-03');
    assert.equal(expiryFrom('2026-01-31', 1), '2026-02-28');
    assert.equal(expiryFrom('2027-12-15', 1), '2028-01-15');
    assert.equal(expiryFrom('2024-02-29', 12), '2025-02-28');
    assert.equal(expiryFrom('2026-03-03', null), null);
    assert.equal(expiryFrom('not a date', 12), null);
  });
});

describe('the keys a request may carry', () => {
  it('keeps the offered groups and the club\'s own role ids, drops everything else, no repeats', () => {
    const ids = new Set(['n1']);
    assert.deepEqual(cleanNeededBy([GROUP_COACHES, 'group:everyone', nameKey('n1'), nameKey('zz'), GROUP_COACHES, 7, 'seat:owner'], ids),
      [GROUP_COACHES, nameKey('n1')]);
    assert.deepEqual(cleanNeededBy('nope', ids), []);
  });
  it('lists the groups as the drawing offers them, then the club\'s roles by name', () => {
    const names: Record<string, string> = { a: 'Umpire', b: 'Bench helper' };
    assert.deepEqual(orderKeys([nameKey('a'), GROUP_BOARD, nameKey('b'), GROUP_COACHES], id => names[id] ?? null),
      [GROUP_COACHES, GROUP_BOARD, nameKey('b'), nameKey('a')]);
    assert.deepEqual(orderKeys([nameKey('gone')], () => null), [], 'a removed role name is left out');
  });
});

describe('the tab', () => {
  it('Document types is a tab, never a person\'s page', () => {
    const tabs = peopleTabs('/club/admin');
    assert.ok(tabs.some(t => t.id === 'document-types' && t.href === '/club/admin/people/document-types'));
    assert.equal(peoplePersonId('/club/admin/people/document-types', '/club/admin'), null);
    assert.equal(peoplePersonId('/club/admin/people/documents', '/club/admin'), null);
    assert.equal(peoplePersonId('/club/admin/people/abc', '/club/admin'), 'abc');
    assert.ok(PEOPLE_WORDS.tabs['document-types']);
  });
  it('says the empty state and the lengths in the settled words', () => {
    assert.equal(PEOPLE_WORDS.types.lasts(null), 'Never expires');
    assert.equal(PEOPLE_WORDS.types.lasts(36), '36 months');
    assert.equal(PEOPLE_WORDS.types.lasts(1), '1 month');
    assert.equal(PEOPLE_WORDS.types.foot(31), '31 people will need it.');
    assert.equal(PEOPLE_WORDS.types.nudge(3, 3), '3 more people now need it and are Missing.');
    assert.equal(PEOPLE_WORDS.types.nudge(0, 0), '');
  });
});
